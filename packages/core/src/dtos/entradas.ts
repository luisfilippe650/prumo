import { z } from "zod";

export const mesSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use o formato AAAA-MM");
const mes = mesSchema;
const dataIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use o formato AAAA-MM-DD");
const centavos = z.number().int().positive();
const texto = z.string().trim().min(1).max(120);

export const novaContaSchema = z.object({
  nome: texto,
  diaVencimento: z.number().int().min(1).max(31),
});

export const definirOrcamentoSchema = z.object({ valorCentavos: centavos.nullable() });

export const novaCategoriaSchema = z.object({ nome: texto });

export const novaMetaSchema = z.object({
  nome: texto,
  valorAlvoCentavos: centavos,
  prazo: mes,
  /** Quanto já está guardado ao criar a meta. */
  guardadoCentavos: z.number().int().min(0).default(0),
});

/** Nome de uma preferência de tela, por exemplo "compras.tabela". */
export const chaveDePreferenciaSchema = z.string().regex(/^[a-z][a-z0-9_.]{0,39}$/, "Chave inválida");

/** Qualquer JSON, desde que pequeno: são só colunas, filtros e nomes de visões. */
export const valorDePreferenciaSchema = z.unknown().refine((valor) => JSON.stringify(valor ?? null).length <= 20_000, "Preferência grande demais");

export const guardarNaMetaSchema = z.object({ valorCentavos: centavos });

const categoriaOpcional = z.number().int().nullable().default(null);

export const novoLancamentoFixoSchema = z
  .object({
    nome: texto,
    tipo: z.enum(["renda", "gasto"]),
    valorCentavos: centavos,
    mesInicio: mes,
    mesFim: mes.nullable().default(null),
    categoriaId: categoriaOpcional,
  })
  .refine((l) => l.mesFim === null || l.mesFim >= l.mesInicio, {
    message: "O mês final não pode ser antes do inicial",
    path: ["mesFim"],
  });

const parcelamento = {
  valorParcelaCentavos: centavos,
  totalParcelas: z.number().int().min(1).max(120),
  primeiroMes: mes,
};

export const novaCompraSchema = z.object({
  contaId: z.number().int(),
  categoriaId: categoriaOpcional,
  descricao: texto,
  ...parcelamento,
  /** Se informado, metade de cada parcela vira um valor a receber dessa pessoa. */
  divisao: z.object({ pessoa: texto }).optional(),
});

export const novoRecebivelSchema = z.object({
  pessoa: texto,
  descricao: texto,
  ...parcelamento,
});

export const novoPagamentoSchema = z.object({
  origem: z.enum(["compra", "recebivel"]),
  origemId: z.number().int(),
  mes,
  /** Se omitido, usa o valor da parcela. */
  valorCentavos: centavos.optional(),
  /** Se omitida, usa a data de hoje. */
  data: dataIso.optional(),
});

export const saldoInicialSchema = z.object({
  mes,
  valorCentavos: z.number().int(),
});

export const consultaDeProjecaoSchema = z.object({
  mesInicial: mes.optional(),
  quantidade: z.number().int().min(1).max(60).default(12),
});

export const mudancaSchema = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.literal("valor_fixo"), lancamentoId: z.number().int(), valorCentavos: centavos }),
  z.object({ tipo: z.literal("valor_parcela"), compraId: z.number().int(), valorParcelaCentavos: centavos }),
  z.object({
    tipo: z.literal("nova_compra"),
    compra: z.object({ contaId: z.number().int(), categoriaId: categoriaOpcional, descricao: texto, ...parcelamento }),
    /** Igual ao cadastro: metade de cada parcela volta como valor a receber dessa pessoa. */
    divisao: z.object({ pessoa: texto }).optional(),
  }),
]);

export const simulacaoSchema = consultaDeProjecaoSchema.extend({ mudanca: mudancaSchema });

export type NovaMeta = z.output<typeof novaMetaSchema>;
export type GuardarNaMeta = z.output<typeof guardarNaMetaSchema>;
export type NovaCategoria = z.output<typeof novaCategoriaSchema>;
export type NovaConta = z.output<typeof novaContaSchema>;
export type NovoLancamentoFixo = z.output<typeof novoLancamentoFixoSchema>;
export type NovaCompra = z.output<typeof novaCompraSchema>;
export type NovoRecebivel = z.output<typeof novoRecebivelSchema>;
export type NovoPagamento = z.output<typeof novoPagamentoSchema>;
export type ConsultaDeProjecao = z.output<typeof consultaDeProjecaoSchema>;
export type EntradaDeSimulacao = z.output<typeof simulacaoSchema>;
