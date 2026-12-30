import { guardarNaMetaSchema, novaCompraSchema, novaMetaSchema, novoPagamentoSchema, type FinancasService } from "@financas/core";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { comTratamentoDeErro, respostaComDados, respostaComTexto } from "../resposta";

const confirmado = z
  .boolean()
  .default(false)
  .describe("Deixe false para só ver o que seria gravado. Use true somente depois que o usuário disser sim.");

const reais = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Preferência da aba Claude: quem liga abre mão da confirmação, e as gravações valem na hora. Desligada por padrão. */
export const CHAVE_GRAVAR_SEM_CONFIRMAR = "claude.gravar_sem_confirmar";

function pedirConfirmacao(resumo: string) {
  return respostaComTexto(
    `NADA FOI GRAVADO. Isto será gravado: ${resumo}\n` +
      "Mostre isso ao usuário e espere a confirmação. Se ele concordar, chame a ferramenta de novo com confirmado=true.",
  );
}

export function registrarAlteracoes(servidor: McpServer, servico: FinancasService): void {
  /** Lida a cada chamada: o usuário pode mudar a opção no app com o Claude aberto. */
  const podeGravar = (confirmadoPeloUsuario: boolean) =>
    confirmadoPeloUsuario || (servico.obterPreferencia(CHAVE_GRAVAR_SEM_CONFIRMAR) as { ligado?: boolean } | null)?.ligado === true;

  servidor.registerTool(
    "cadastrar_compra",
    {
      description:
        "Cadastra uma compra parcelada. Se informar `divisao`, metade de cada parcela vira um valor a receber da outra pessoa. " +
        "Grava dados: só use com confirmado=true depois de o usuário confirmar. Valores em centavos.",
      inputSchema: { ...novaCompraSchema.shape, confirmado },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    comTratamentoDeErro(({ confirmado: ok, ...dados }) => {
      const compra = novaCompraSchema.parse(dados);
      if (!podeGravar(ok)) {
        const divisao = compra.divisao ? `, dividida com ${compra.divisao.pessoa}` : "";
        const categoria = servico.listarCategorias().find((c) => c.id === compra.categoriaId);
        const naCategoria = categoria ? `, categoria ${categoria.nome}` : "";
        return pedirConfirmacao(
          `compra "${compra.descricao}", ${compra.totalParcelas}x de ${reais(compra.valorParcelaCentavos)} a partir de ${compra.primeiroMes}${naCategoria}${divisao}.`,
        );
      }
      return respostaComDados(servico.cadastrarCompra(compra));
    }),
  );

  servidor.registerTool(
    "registrar_pagamento",
    {
      description:
        "Registra que uma parcela de compra foi paga, ou que um valor a receber foi recebido. " +
        "Grava dados: só use com confirmado=true depois de o usuário confirmar. Valores em centavos.",
      inputSchema: { ...novoPagamentoSchema.shape, confirmado },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    comTratamentoDeErro(({ confirmado: ok, ...dados }) => {
      const pagamento = novoPagamentoSchema.parse(dados);
      if (!podeGravar(ok)) {
        const tipo = pagamento.origem === "compra" ? "pagamento da compra" : "recebimento do valor a receber";
        const valor = pagamento.valorCentavos ? reais(pagamento.valorCentavos) : "o valor da parcela";
        return pedirConfirmacao(`${tipo} nº ${pagamento.origemId}, parcela de ${pagamento.mes}, no valor de ${valor}.`);
      }
      return respostaComDados(servico.registrarPagamento(pagamento));
    }),
  );

  servidor.registerTool(
    "criar_meta",
    {
      description:
        "Cria uma meta de economia (valor alvo, prazo e quanto já foi guardado). " +
        "Grava dados: só use com confirmado=true depois de o usuário confirmar. Valores em centavos.",
      inputSchema: { ...novaMetaSchema.shape, confirmado },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    comTratamentoDeErro(({ confirmado: ok, ...dados }) => {
      const meta = novaMetaSchema.parse(dados);
      if (!podeGravar(ok)) return pedirConfirmacao(`meta "${meta.nome}" de ${reais(meta.valorAlvoCentavos)}, já guardado ${reais(meta.guardadoCentavos)}.`);
      return respostaComDados(servico.criarMeta(meta));
    }),
  );

  servidor.registerTool(
    "guardar_na_meta",
    {
      description:
        "Soma um valor ao que já foi guardado numa meta (o 'guardei R$ X'). " +
        "Grava dados: só use com confirmado=true depois de o usuário confirmar. Valor em centavos.",
      inputSchema: { metaId: z.number().int(), ...guardarNaMetaSchema.shape, confirmado },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    comTratamentoDeErro(({ confirmado: ok, metaId, ...dados }) => {
      const valor = guardarNaMetaSchema.parse(dados);
      if (!podeGravar(ok)) return pedirConfirmacao(`guardar ${reais(valor.valorCentavos)} na meta nº ${metaId}.`);
      return respostaComDados(servico.guardarNaMeta(metaId, valor));
    }),
  );
}
