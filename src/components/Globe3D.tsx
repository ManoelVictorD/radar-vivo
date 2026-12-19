import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { REGIONS } from '../lib/regions';
import type { RegionActivity, RegionId } from '../lib/types';

interface Globe3DProps {
  activity: RegionActivity;
}

/** Converte latitude/longitude para vetor 3D na esfera de raio r. */
export function latLonToVec3(lat: number, lon: number, r: number): THREE.Vector3 {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta),
  );
}

/** Sonda WebGL com um canvas de teste — sem criar o renderer. */
function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}
function activityColor(v: number): number {
  if (v >= 0.8) return 0xf87171; // vermelho — região sob pressão
  if (v >= 0.62) return 0xf59e0b; // âmbar — atenção
  return 0x4ade80; // verde-radar — normal
}

/**
 * Globo 3D (Three.js): esfera com grade, pins por região e arcos do
 * hub de São Paulo para os demais polos. Gira sozinho; arrastar gira
 * manualmente. Sem WebGL, mostra mensagem — nunca tela em branco.
 */
export default function Globe3D({ activity }: Globe3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const activityRef = useRef(activity);
  // A disponibilidade de WebGL é estado inicial (sondagem no primeiro
  // render), não efeito — o fallback aparece sem render em cascata.
  const [webglError] = useState(() => !isWebGLAvailable());

  // Mantém a ref com a atividade mais recente sem escrever nela no render.
  useEffect(() => {
    activityRef.current = activity;
  });

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || webglError) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      // A sonda inicial já cobre o caso comum; se a criação falhar aqui,
      // o globo fica vazio em vez de quebrar a página (o restante do
      // painel continua funcionando).
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      mount.clientWidth / Math.max(1, mount.clientHeight),
      0.1,
      100,
    );
    camera.position.set(0, 0.6, 3.4);
    camera.lookAt(0, 0, 0);

    const globe = new THREE.Group();
    scene.add(globe);

    // Esfera base + grade (wireframe).
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 48),
      new THREE.MeshBasicMaterial({ color: 0x16222e, transparent: true, opacity: 0.92 }),
    );
    globe.add(sphere);
    const wire = new THREE.Mesh(
      new THREE.SphereGeometry(1.001, 24, 18),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        wireframe: true,
        transparent: true,
        opacity: 0.14,
      }),
    );
    globe.add(wire);

    // Linhas de latitude/longitude (grade de sala de controle).
    const gridMaterial = new THREE.LineBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.22,
    });
    for (let lat = -60; lat <= 60; lat += 30) {
      const points: THREE.Vector3[] = [];
      for (let lon = -180; lon <= 180; lon += 5) {
        points.push(latLonToVec3(lat, lon, 1.002));
      }
      globe.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), gridMaterial));
    }
    for (let lon = -150; lon <= 150; lon += 30) {
      const points: THREE.Vector3[] = [];
      for (let lat = -90; lat <= 90; lat += 5) {
        points.push(latLonToVec3(lat, lon, 1.002));
      }
      globe.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), gridMaterial));
    }

    // Estrelas de fundo.
    const starCount = 420;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const v = new THREE.Vector3(
        Math.random() * 2 - 1,
        Math.random() * 2 - 1,
        Math.random() * 2 - 1,
      )
        .normalize()
        .multiplyScalar(2.6 + Math.random() * 1.6);
      starPos.set([v.x, v.y, v.z], i * 3);
    }
    const stars = new THREE.Points(
      new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(starPos, 3)),
      new THREE.PointsMaterial({ color: 0x9ca3af, size: 0.014, transparent: true, opacity: 0.7 }),
    );
    scene.add(stars);

    // Pins por região + arcos a partir de São Paulo (hub central).
    const pins = new Map<RegionId, THREE.Mesh>();
    const hub = latLonToVec3(-23.55, -46.63, 1.02);
    const arcMaterial = new THREE.LineBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.55,
    });
    for (const region of REGIONS) {
      const pos = latLonToVec3(region.lat, region.lon, 1.02);
      const pin = new THREE.Mesh(
        new THREE.SphereGeometry(0.022, 12, 12),
        new THREE.MeshBasicMaterial({ color: activityColor(0.5) }),
      );
      pin.position.copy(pos);
      globe.add(pin);
      pins.set(region.id, pin);

      if (region.id === 'sp') continue;
      const mid = pos.clone().add(hub).multiplyScalar(0.5).normalize().multiplyScalar(1.35);
      const curve = new THREE.QuadraticBezierCurve3(hub, mid, pos);
      const arc = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)),
        arcMaterial,
      );
      globe.add(arc);
    }

    // Arrastar para girar.
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    // Rotação inicial: o Brasil (hub de São Paulo) de frente para a câmera.
    // Azimute de SP ≈ +0,76 rad e elevação ≈ −0,54 rad — a rotação compensa.
    let targetRotY = -0.76;
    let targetRotX = -0.15;
    const onDown = (e: PointerEvent): void => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent): void => {
      if (!dragging) return;
      targetRotY += (e.clientX - lastX) * 0.005;
      targetRotX = THREE.MathUtils.clamp(targetRotX + (e.clientY - lastY) * 0.003, -0.6, 0.6);
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = (): void => {
      dragging = false;
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerup', onUp);

    const ro = new ResizeObserver(() => {
      const w = mount.clientWidth;
      const h = Math.max(1, mount.clientHeight);
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    });
    ro.observe(mount);

    let raf = 0;
    const animate = (): void => {
      raf = requestAnimationFrame(animate);
      if (!dragging) targetRotY += 0.0016;
      globe.rotation.y += (targetRotY - globe.rotation.y) * 0.06;
      globe.rotation.x += (targetRotX - globe.rotation.x) * 0.06;
      // Pins respiram com a atividade da região.
      for (const [id, pin] of pins) {
        const act = activityRef.current[id] ?? 0.5;
        const scale = 0.8 + act * 1.1;
        pin.scale.setScalar(scale);
        (pin.material as THREE.MeshBasicMaterial).color.setHex(activityColor(act));
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerup', onUp);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          const mat = obj.material as THREE.Material | THREE.Material[];
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat.dispose();
        }
      });
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, [webglError]);

  if (webglError) {
    return (
      <div className="globe-wrap">
        <div className="globe-fallback">
          <p>
            O globo 3D precisa de WebGL, indisponível neste navegador. Os KPIs, o radar de
            anomalias e o feed de eventos continuam funcionando normalmente.
          </p>
        </div>
      </div>
    );
  }

  return <div className="globe-wrap" ref={mountRef} role="img" aria-label="Globo 3D com atividade por região" />;
}
