/** Uma compra já categorizada, usada como exemplo para aprender. */
export interface ExemploDeCategoria {
  descricao: string;
  categoriaId: number;
}

export interface CategoriaConhecida {
  id: number;
  nome: string;
}

export type Classificador = (descricao: string) => number | null;

/** Palavras que aparecem em quase toda linha de extrato e não dizem onde o dinheiro foi parar. */
const PALAVRAS_SEM_VALOR = new Set([
  "COMPRA", "COMPRAS", "PAGAMENTO", "PAGTO", "PIX", "ENVIADO", "ENVIADA", "RECEBIDO", "TRANSFERENCIA", "TED", "DOC", "DEBITO", "CREDITO",
  "CARTAO", "PARC", "PARCELA", "NO", "NA", "DE", "DA", "DO", "EM", "PARA", "COM", "LTDA", "SA", "ME", "BR", "BRASIL", "CPF", "CNPJ",
]);

/** "UBER *TRIP 12/03 SAO PAULO" → "UBER TRIP SAO PAULO": sem acento, sem números, sem pontuação. */
export function normalizarDescricao(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** A "marca" da descrição: a primeira palavra que diz algo ("PAGAMENTO IFOOD *PIZZA 12" → "IFOOD"). */
function marcaDaDescricao(texto: string): string {
  const palavras = normalizarDescricao(texto)
    .split(" ")
    .filter((p) => p.length > 1 && !PALAVRAS_SEM_VALOR.has(p));
  return palavras[0] ?? "";
}

/**
 * Palavras-chave de estabelecimentos comuns no Brasil, ligadas ao nome de uma categoria.
 * Só valem se a pessoa tiver uma categoria com esse nome (sem acento e sem diferença de maiúsculas).
 */
const PALAVRAS_POR_CATEGORIA: Record<string, string[]> = {
  ALIMENTACAO: ["IFOOD", "RAPPI", "RESTAURANTE", "LANCHONETE", "PADARIA", "MERCADO", "SUPERMERCADO", "ATACADAO", "ASSAI", "CARREFOUR", "PAO DE ACUCAR", "DIA", "HORTIFRUTI", "ACOUGUE", "MCDONALDS", "BURGER", "PIZZA", "CAFE"],
  TRANSPORTE: ["UBER", "NOVENTA E NOVE", "CABIFY", "POSTO", "COMBUSTIVEL", "SHELL", "IPIRANGA", "ESTACIONAMENTO", "PEDAGIO", "SEM PARAR", "METRO", "BILHETE UNICO", "ONIBUS"],
  ASSINATURAS: ["NETFLIX", "SPOTIFY", "DISNEY", "HBO", "MAX", "PRIME VIDEO", "AMAZON PRIME", "YOUTUBE", "APPLE COM", "GOOGLE", "DEEZER", "GLOBOPLAY", "CRUNCHYROLL", "ICLOUD", "CHATGPT", "OPENAI"],
  SAUDE: ["FARMACIA", "DROGARIA", "DROGASIL", "RAIA", "PACHECO", "PAGUE MENOS", "HOSPITAL", "CLINICA", "LABORATORIO", "ODONTO", "DENTISTA", "UNIMED"],
  LAZER: ["CINEMA", "INGRESSO", "SYMPLA", "STEAM", "PLAYSTATION", "XBOX", "NINTENDO", "SHOW", "TEATRO", "BAR", "CERVEJARIA"],
  MORADIA: ["ALUGUEL", "CONDOMINIO", "ENERGIA", "ENEL", "CEMIG", "SABESP", "COPEL", "LUZ", "AGUA", "INTERNET", "VIVO", "CLARO", "TIM", "OI", "NET", "IPTU"],
};

function ehPalavraInteira(texto: string, chave: string): boolean {
  return new RegExp(`(^| )${chave}( |$)`).test(texto);
}

/**
 * Cria um classificador que sugere a categoria de uma descrição, em duas etapas:
 * primeiro o que a própria pessoa já categorizou (a categoria mais usada para aquela marca), depois as palavras-chave conhecidas.
 * Devolve null quando não tem palpite — nunca chuta.
 */
export function criarClassificador(exemplos: ExemploDeCategoria[], categorias: CategoriaConhecida[]): Classificador {
  const contagem = new Map<string, Map<number, number>>();
  for (const { descricao, categoriaId } of exemplos) {
    const marca = marcaDaDescricao(descricao);
    if (!marca) continue;
    const dessaMarca = contagem.get(marca) ?? new Map<number, number>();
    dessaMarca.set(categoriaId, (dessaMarca.get(categoriaId) ?? 0) + 1);
    contagem.set(marca, dessaMarca);
  }
  const aprendida = new Map<string, number>();
  for (const [marca, votos] of contagem) aprendida.set(marca, [...votos.entries()].sort((a, b) => b[1] - a[1])[0][0]);

  const idPorNome = new Map(categorias.map((c) => [normalizarDescricao(c.nome).replace(/ /g, ""), c.id]));

  return (descricao) => {
    const marca = marcaDaDescricao(descricao);
    const doHistorico = marca ? aprendida.get(marca) : undefined;
    if (doHistorico !== undefined && categorias.some((c) => c.id === doHistorico)) return doHistorico;

    const normalizada = normalizarDescricao(descricao);
    for (const [nome, palavras] of Object.entries(PALAVRAS_POR_CATEGORIA)) {
      const id = idPorNome.get(nome);
      if (id !== undefined && palavras.some((p) => ehPalavraInteira(normalizada, p))) return id;
    }
    return null;
  };
}
