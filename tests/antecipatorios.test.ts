// Testes antecipatórios (A109): golden (tokens da identidade) +
// combinatorial (paleta própria × proibida) + metamórfico (CSS estável).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../src/index.css", import.meta.url), "utf8");

describe("antecipatórios: golden, combinatorial, metamórfico", () => {
  it("golden: tokens da sala de controle presentes", () => {
    for (const token of ["--bg:", "--panel:", "--radar:", "--cyan:", "--mono:"]) {
      expect(css).toContain(token);
    }
  });
  it("combinatorial: nenhuma cor da paleta Armadaine na identidade", () => {
    const baixo = css.toLowerCase();
    for (const cor of ["#0a1628", "#00d4b8", "#ffb020"]) expect(baixo).not.toContain(cor);
  });
  it("metamórfico: reler o CSS produz o mesmo conjunto de tokens", () => {
    const tokens = (s: string) => [...s.matchAll(/--[a-z-]+\s*:/g)].map((m) => m[0]).sort();
    expect(tokens(css)).toEqual(tokens(readFileSync(new URL("../src/index.css", import.meta.url), "utf8")));
    expect(tokens(css).length).toBeGreaterThanOrEqual(5);
  });
});
