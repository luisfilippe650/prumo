/** Como uma tabela ou lista está configurada: colunas visíveis (na ordem), ordenação e filtro. */
export interface Visao {
  colunas: string[];
  ordem: { coluna: string; direcao: "asc" | "desc" } | null;
  filtro: string;
}

/** O que fica guardado: a visão que está em uso e as que a pessoa salvou com nome. */
export interface PreferenciasDaTabela {
  atual: Visao;
  salvas: Array<{ nome: string; visao: Visao }>;
}

export interface ColunaDefinida<T> {
  id: string;
  titulo: string;
  /** Valor usado para ordenar. */
  valor: (linha: T) => string | number;
  /** Texto usado no filtro; se faltar, usa o valor. */
  texto?: (linha: T) => string;
}

const semAcento = (texto: string) => texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Descarta colunas que não existem mais, para uma visão antiga não quebrar depois de uma atualização. */
export function ajustarVisao(visao: Visao, idsConhecidos: string[], idsPadrao: string[]): Visao {
  const colunas = visao.colunas.filter((id) => idsConhecidos.includes(id));
  return {
    colunas: colunas.length > 0 ? colunas : idsPadrao,
    ordem: visao.ordem && idsConhecidos.includes(visao.ordem.coluna) ? visao.ordem : null,
    filtro: typeof visao.filtro === "string" ? visao.filtro : "",
  };
}

export function filtrarEOrdenar<T>(linhas: T[], colunas: Array<ColunaDefinida<T>>, visao: Visao): T[] {
  const termo = semAcento(visao.filtro.trim());
  const visiveis = colunas.filter((c) => visao.colunas.includes(c.id));
  const filtradas = termo
    ? linhas.filter((linha) => visiveis.some((c) => semAcento((c.texto ?? ((l: T) => String(c.valor(l))))(linha)).includes(termo)))
    : [...linhas];
  const ordem = visao.ordem;
  const coluna = ordem && colunas.find((c) => c.id === ordem.coluna);
  if (!ordem || !coluna) return filtradas;
  const sinal = ordem.direcao === "asc" ? 1 : -1;
  return filtradas.sort((a, b) => {
    const va = coluna.valor(a);
    const vb = coluna.valor(b);
    const comparacao = typeof va === "number" && typeof vb === "number" ? va - vb : String(va).localeCompare(String(vb), "pt-BR");
    return comparacao * sinal;
  });
}

export function alternarColuna(colunas: string[], id: string, todas: string[]): string[] {
  if (colunas.includes(id)) return colunas.length > 1 ? colunas.filter((c) => c !== id) : colunas;
  // Volta para o lugar de origem, respeitando a ordem em que as colunas foram definidas.
  const ordenadas = [...colunas, id];
  return ordenadas.sort((a, b) => todas.indexOf(a) - todas.indexOf(b));
}

export function moverColuna(colunas: string[], id: string, deslocamento: -1 | 1): string[] {
  const de = colunas.indexOf(id);
  const para = de + deslocamento;
  if (de < 0 || para < 0 || para >= colunas.length) return colunas;
  const nova = [...colunas];
  [nova[de], nova[para]] = [nova[para], nova[de]];
  return nova;
}

/** Clicar de novo na mesma coluna inverte; uma terceira vez tira a ordenação. */
export function proximaOrdem(atual: Visao["ordem"], coluna: string): Visao["ordem"] {
  if (atual?.coluna !== coluna) return { coluna, direcao: "asc" };
  return atual.direcao === "asc" ? { coluna, direcao: "desc" } : null;
}
