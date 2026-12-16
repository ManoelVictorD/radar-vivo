/** Regressão 16/12/2026: captura quase vazia — canvas 3D não
 * renderizou no tempo e a casca inicial era vazia. */
import { describe, expect, it } from 'vitest';
import app from '../src/App.tsx?raw';
import index from '../index.html?raw';
describe('carga do globo', () => {
  it('globo lazy com fallback', () => {
    expect(app).toContain("lazy(() => import('./components/Globe3D'))");
    expect(app).toContain('Carregando o globo 3D');
  });
  it('casca inicial nomeada', () => {
    expect(index).toContain('RADAR VIVO — torre de controle');
  });
});
