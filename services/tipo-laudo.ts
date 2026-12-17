/**
 * Tipo do laudo (LTCAT, PPRA, PGR...).
 * ATENÇÃO: o enum e as regras abaixo espelham o `tipo-laudo.enum.ts` e o
 * `tipo-laudo.util.ts` do peritium-api. Se mudar um, mude o outro.
 */

export const TIPOS_LAUDO = [
  "LTCAT",
  "PPRA",
  "PGR",
  "PCMSO",
  "PPP",
  "PERICULOSIDADE",
  "ERGONOMIA",
  "PERICIAL",
  "AMBIENTAL",
  "OUTROS",
] as const;

export type TipoLaudo = (typeof TIPOS_LAUDO)[number];

// Regras na ordem de prioridade: o primeiro tipo que casa no título vence.
const REGRAS_TITULO: Array<[TipoLaudo, RegExp]> = [
  ["LTCAT", /\bLTCAT\b|CONDICOES AMBIENTAIS/],
  ["PPRA", /\bPPRA\b/],
  ["PGR", /\bPGR\b/],
  ["PCMSO", /\bPCMSO\b/],
  ["PPP", /\bPPP\b/],
  ["PERICULOSIDADE", /\bLTIP\b|\bLTPI\b|PERICULOSIDADE/],
  ["ERGONOMIA", /\bAET\b|ERGONOMI/],
  ["PERICIAL", /PERICIAL|PERICIA|INSALUBRIDADE/],
];

// Quando o título não ajuda, o nome do arquivo ainda pode dizer o tipo.
const REGRAS_ARQUIVO: Array<[TipoLaudo, RegExp]> = [
  ["LTCAT", /LTCAT/],
  ["PPRA", /PPRA/],
  ["PGR", /PGR/],
  ["PCMSO", /PCMSO/],
];

// Avaliações de riscos ambientais, em geral antigas. Só valem depois do nome do
// arquivo: se o arquivo diz LTCAT, o laudo é LTCAT.
const REGRAS_TITULO_GENERICAS: Array<[TipoLaudo, RegExp]> = [
  [
    "AMBIENTAL",
    /RISCOS? (AMBIENTA|OCUPACIONA)|AVALIACAO.{0,20}AMBIENTAL|LAUDO (TECNICO )?AMBIENTAL|LEVANTAMENTO.{0,30}AMBIENTA|HIGIENE DO TRABALHO/,
  ],
];

/** Maiúsculas, sem acento e sem pontos ("L.T.C.A.T." vira "LTCAT"). */
function normalizar(texto: string | null | undefined): string {
  return (texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .replace(/\./g, "");
}

function primeiroTipo(
  regras: Array<[TipoLaudo, RegExp]>,
  texto: string,
): TipoLaudo | null {
  for (const [tipo, regra] of regras) {
    if (regra.test(texto)) return tipo;
  }
  return null;
}

/** Classifica pelo título e pelo nome do arquivo (mesmas regras da API). */
export function classificarTipoLaudo(
  titulo: string | null | undefined,
  caminhoArquivo?: string | null,
): TipoLaudo {
  const tituloNormalizado = normalizar(titulo);

  return (
    primeiroTipo(REGRAS_TITULO, tituloNormalizado) ??
    primeiroTipo(REGRAS_ARQUIVO, normalizar(caminhoArquivo)) ??
    primeiroTipo(REGRAS_TITULO_GENERICAS, tituloNormalizado) ??
    "OUTROS"
  );
}

/** Aceita o valor devolvido pela IA só se for um dos tipos conhecidos. */
export function lerTipoDaIA(valor: unknown): TipoLaudo | null {
  if (typeof valor !== "string") return null;

  const tipo = valor.trim().toUpperCase();
  return (TIPOS_LAUDO as readonly string[]).includes(tipo)
    ? (tipo as TipoLaudo)
    : null;
}

/**
 * Tipo final do laudo: o que a IA leu no documento e, quando ela não souber
 * (vazio, inválido ou "OUTROS"), as regras por título e nome do arquivo.
 */
export function definirTipoLaudo(
  tipoDaIA: TipoLaudo | null,
  titulo: string | null | undefined,
  caminhoArquivo: string,
): TipoLaudo {
  if (tipoDaIA && tipoDaIA !== "OUTROS") return tipoDaIA;
  return classificarTipoLaudo(titulo, caminhoArquivo);
}
