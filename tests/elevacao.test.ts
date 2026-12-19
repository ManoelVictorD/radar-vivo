// elevacao.test.ts — onda 7 (16/12/2026, piso A85/A88/A89): snapshot
// estrutural da página, guarda anti-innerHTML dinâmico e teto de monolito
// de UI (<=800 linhas). Axe/visual/performance rodam em
// scripts/elevacao-ui.mjs no CI; coverage/mutação têm comandos próprios.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = process.cwd();
const SCAN = ["src"];
const HTML = "index.html";

function arquivos(dir: string): string[] {
  const out: string[] = [];
  for (const nome of readdirSync(join(RAIZ, dir))) {
    const rel = `${dir}/${nome}`;
    if (statSync(join(RAIZ, rel)).isDirectory()) out.push(...arquivos(rel));
    else out.push(rel);
  }
  return out;
}

describe("elevação onda 7", () => {
  it("snapshot estrutural da página (ids em ordem, um h1)", () => {
    const html = readFileSync(join(RAIZ, HTML), "utf8");
    const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids).toMatchSnapshot();
    expect((html.match(/<h1[ >]/g) ?? []).length).toBeLessThanOrEqual(1);
    expect(html).toContain('lang="pt-BR"');
  });

  it("nenhum innerHTML dinâmico/eval em src (texto via textContent/JSX)", () => {
    for (const dir of SCAN) {
      for (const rel of arquivos(dir)) {
        if (!/\.(ts|tsx|js|mjs)$/.test(rel) || /\.test\./.test(rel)) continue;
        const codigo = readFileSync(join(RAIZ, rel), "utf8")
          .replace(/\/\*[\s\S]*?\*\//g, "")
          .replace(/\/\/.*$/gm, "");
        expect(codigo, rel).not.toMatch(/\.(innerHTML|outerHTML)\s*\+?=/);
        expect(codigo, rel).not.toMatch(/insertAdjacentHTML\s*\(/);
        expect(codigo, rel).not.toMatch(/\beval\s*\(/);
        expect(codigo, rel).not.toContain("dangerouslySetInnerHTML");
      }
    }
  });

  it("nenhum arquivo de UI acima de 800 linhas (A89)", () => {
    for (const dir of SCAN) {
      for (const rel of arquivos(dir)) {
        if (!/\.(tsx|jsx|html)$/.test(rel) || /\.test\./.test(rel)) continue;
        const linhas = readFileSync(join(RAIZ, rel), "utf8").split("\n").length;
        expect(linhas, rel).toBeLessThanOrEqual(800);
      }
    }
  });
});

// Fronteira exata de nível de anomalia (mata mutante >= virando >).
import { scoreToLevel } from "../src/lib/anomaly";

describe("elevação onda 7 — fronteira de anomalia", () => {
  it("score exatamente 80 é crítica; 60 é alta", () => {
    expect(scoreToLevel(80)).toBe("critica");
    expect(scoreToLevel(60)).toBe("alta");
    expect(scoreToLevel(59)).toBe("moderada");
  });
});

// Regressao 2026-12-19 (AUD-04): axe serious aria-prohibited-attr nos
// graficos (aria-label em div sem role) e scrollable-region-focusable na
// lista de eventos no mobile; region moderate nos controles fora de
// landmark. Grafico ganha role="img", lista rolavel ganha tabIndex e
// nome, controles viram section com aria-label (region).
describe("regressao aria-prohibited-attr e scrollable-region-focusable", () => {
  it("globo e radar tem role img com o rotulo", () => {
    const globo = readFileSync(join(RAIZ, "src/components/Globe3D.tsx"), "utf8");
    const radar = readFileSync(join(RAIZ, "src/components/AnomalyRadar.tsx"), "utf8");
    expect(globo).toContain('role="img" aria-label="Globo 3D com atividade por região"');
    expect(radar).toContain('role="img" aria-label="Radar de anomalias por dimensão"');
  });
  it("lista de eventos rolavel e focavel com nome", () => {
    const feed = readFileSync(join(RAIZ, "src/components/EventFeed.tsx"), "utf8");
    expect(feed).toContain('className="event-list" tabIndex={0} aria-label=');
  });
  it("controles sao section com aria-label, dentro de landmark", () => {
    const app = readFileSync(join(RAIZ, "src/App.tsx"), "utf8");
    expect(app).toContain('<section className="panel controls" aria-label="Controles da simulação">');
  });
});
