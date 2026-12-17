import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  classificarTipoLaudo,
  definirTipoLaudo,
  lerTipoDaIA,
} from "./tipo-laudo.js";

describe("classificarTipoLaudo", () => {
  const casos: Array<[string, string]> = [
    ["LTCAT - CAS INDUSTRIAL LTDA", "LTCAT"],
    ["L.T.C.A.T. - ECOLIMP SERVIÇOS AUTOMOTIVOS LTDA", "LTCAT"],
    ["PPRA - CIA. HERING", "PPRA"],
    ["PGR - Empresa", "PGR"],
    ["PCMSO - Empresa", "PCMSO"],
    ["PPP - Prefeitura Municipal de Cosmópolis", "PPP"],
    ["Laudo de Periculosidade - Empresa", "PERICULOSIDADE"],
    ["Análise Ergonômica - Empresa", "ERGONOMIA"],
    ["LAUDO PERICIAL - SL Transportes", "PERICIAL"],
    ["LAUDO AMBIENTAL - SCHULZ S.A.", "AMBIENTAL"],
    ["LAUDO DE RISCOS OCUPACIONAIS - HERING TÊXTIL S/A", "AMBIENTAL"],
    ["LAUDO TÉCNICO - OLIVETTI DO BRASIL S.A.", "OUTROS"],
  ];

  for (const [titulo, esperado] of casos) {
    it(`"${titulo}" é ${esperado}`, () => {
      assert.equal(classificarTipoLaudo(titulo), esperado);
    });
  }

  it("o título específico vence o nome do arquivo", () => {
    assert.equal(
      classificarTipoLaudo("PPRA - CIA. HERING", "SC/Blumenau/X/LTCAT_2007.pdf"),
      "PPRA",
    );
  });

  it("o nome do arquivo vence o título ambiental genérico", () => {
    assert.equal(
      classificarTipoLaudo(
        "LAUDO TÉCNICO AMBIENTAL - LAURENTINO PREFEITURA",
        "SC/Laurentino/LAURENTINO_PREFEITURA/LTCAT_2004.pdf",
      ),
      "LTCAT",
    );
  });

  it("não confunde palavras que só contêm a sigla", () => {
    assert.equal(classificarTipoLaudo("LAUDO - PGRAMA INDUSTRIA LTDA"), "OUTROS");
  });

  it("sem título nem arquivo, é OUTROS", () => {
    assert.equal(classificarTipoLaudo(undefined, null), "OUTROS");
  });
});

describe("lerTipoDaIA", () => {
  it("aceita tipos conhecidos, ignorando caixa e espaços", () => {
    assert.equal(lerTipoDaIA("ltcat"), "LTCAT");
    assert.equal(lerTipoDaIA("  Ambiental "), "AMBIENTAL");
  });

  it("rejeita valor desconhecido ou que não é texto", () => {
    assert.equal(lerTipoDaIA("LAUDO QUALQUER"), null);
    assert.equal(lerTipoDaIA(null), null);
    assert.equal(lerTipoDaIA(42), null);
  });
});

describe("definirTipoLaudo", () => {
  it("usa o tipo lido pela IA, mesmo com título genérico", () => {
    assert.equal(
      definirTipoLaudo("PPRA", "LAUDO TÉCNICO - X", "SC/X/a.pdf"),
      "PPRA",
    );
  });

  it("sem tipo da IA, cai nas regras de título e arquivo", () => {
    assert.equal(
      definirTipoLaudo(null, "LAUDO TÉCNICO - X", "SC/X/LTCAT_2004.pdf"),
      "LTCAT",
    );
  });

  it("IA dizendo OUTROS ainda passa pelas regras", () => {
    assert.equal(
      definirTipoLaudo("OUTROS", "PGR - Empresa", "SC/X/a.pdf"),
      "PGR",
    );
  });

  it("sem pista nenhuma, é OUTROS", () => {
    assert.equal(definirTipoLaudo(null, "LAUDO - X", "SC/X/a.pdf"), "OUTROS");
  });
});
