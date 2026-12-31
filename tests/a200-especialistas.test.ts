import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { detectAnomaly } from '../src/lib/anomaly';

// MC/DC: alerta exige historico calculavel E desvio finito E
// modulo do desvio no limiar. Historico curto anula, valor calmo
// anula e valor extremo alerta, cada condicao decidindo sozinha.
const base = {
  kpiId: 'pedidosMin', regionId: 'sp', simSecond: 10,
  clock: '10:00', id: 'mcdc',
} as const;
const historico = [40, 42, 41, 43, 42, 41, 40, 42, 43, 41];
describe('A200 MC/DC e codificacao segura', () => {
  it('cada condicao do alerta decide de forma independente', () => {
    expect(detectAnomaly({ ...base, history: historico, current: 90 })).not.toBeNull();
    expect(detectAnomaly({ ...base, history: historico, current: 42 })).toBeNull();
    expect(detectAnomaly({ ...base, history: [42, 42], current: 90 })).toBeNull();
    expect(detectAnomaly({ ...base, history: historico, current: Number.NaN })).toBeNull();
  });
  it('padrao de codificacao e analisador presentes', () => {
    expect(readFileSync('docs/CODIFICACAO-SEGURA.md', 'utf8')).toContain('PW.5.1');
    expect(readFileSync('eslint.config.js', 'utf8').length).toBeGreaterThan(0);
    expect(readFileSync('docs/SLO.md', 'utf8')).toContain('Caixa-preta');
  });
});
