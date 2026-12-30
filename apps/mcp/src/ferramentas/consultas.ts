import { consultaDeProjecaoSchema, mesSchema, simulacaoSchema, type FinancasService } from "@financas/core";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { comTratamentoDeErro, respostaComDados, respostaComTexto } from "../resposta";

const SOMENTE_LEITURA = { readOnlyHint: true, destructiveHint: false } as const;
const AVISO_CENTAVOS = "Valores em dinheiro vêm em centavos (5990 = R$ 59,90).";

export function registrarConsultas(servidor: McpServer, servico: FinancasService): void {
  servidor.registerTool(
    "ping",
    { description: "Verifica se o servidor MCP do app de finanças está respondendo.", annotations: SOMENTE_LEITURA },
    () => respostaComTexto("pong"),
  );

  servidor.registerTool(
    "resumo_do_mes",
    {
      description: `Mostra rendas, recebíveis, faturas, gastos fixos, sobra e acumulado de um mês. ${AVISO_CENTAVOS}`,
      inputSchema: { mes: mesSchema.describe("Mês no formato AAAA-MM") },
      annotations: SOMENTE_LEITURA,
    },
    comTratamentoDeErro(({ mes }) => respostaComDados(servico.resumoDoMes(mes))),
  );

  servidor.registerTool(
    "projetar_meses",
    {
      description: `Projeta vários meses seguidos (sobra e acumulado). ${AVISO_CENTAVOS}`,
      inputSchema: consultaDeProjecaoSchema.shape,
      annotations: SOMENTE_LEITURA,
    },
    comTratamentoDeErro((consulta) => respostaComDados(servico.projetarMeses(consultaDeProjecaoSchema.parse(consulta)))),
  );

  servidor.registerTool(
    "faturas_por_cartao",
    {
      description: `Mostra a fatura de cada cartão ou conta em um mês e quanto dela ainda falta pagar. ${AVISO_CENTAVOS}`,
      inputSchema: { mes: mesSchema.describe("Mês no formato AAAA-MM") },
      annotations: SOMENTE_LEITURA,
    },
    comTratamentoDeErro(({ mes }) => respostaComDados(servico.faturasPorConta(mes))),
  );

  servidor.registerTool(
    "gastos_por_categoria",
    {
      description: `Mostra quanto cada categoria pesa em um mês (parcelas das compras mais gastos fixos), do maior para o menor. ${AVISO_CENTAVOS}`,
      inputSchema: { mes: mesSchema.describe("Mês no formato AAAA-MM") },
      annotations: SOMENTE_LEITURA,
    },
    comTratamentoDeErro(({ mes }) => respostaComDados(servico.gastosPorCategoria(mes))),
  );

  servidor.registerTool(
    "saude_financeira",
    {
      description: `Indicadores de saúde financeira de um mês: renda, gastos, sobra, % da renda comprometida, taxa de poupança, meses de folga, nível (saudavel, atencao ou critico), tendência dos últimos 6 meses e parcelamentos que terminam logo. Use para montar um plano. ${AVISO_CENTAVOS}`,
      inputSchema: { mes: mesSchema.describe("Mês no formato AAAA-MM") },
      annotations: SOMENTE_LEITURA,
    },
    comTratamentoDeErro(({ mes }) => respostaComDados(servico.saudeFinanceira(mes))),
  );

  servidor.registerTool(
    "sugestoes_para_melhorar",
    {
      description: `Diagnóstico do mês com sugestões para melhorar a saúde financeira: detecta parcelamentos demais, gastos fixos altos, categoria ou cartão dominando, mês acima da média, reserva baixa e recebíveis atrasados. Cada item traz código, tipo (alerta, dica ou positivo), gravidade, uma mensagem e os números. Use como base para montar um plano. ${AVISO_CENTAVOS}`,
      inputSchema: { mes: mesSchema.describe("Mês no formato AAAA-MM") },
      annotations: SOMENTE_LEITURA,
    },
    comTratamentoDeErro(({ mes }) => respostaComDados(servico.sugestoes(mes))),
  );

  servidor.registerTool(
    "orcamentos_do_mes",
    {
      description: `Mostra o limite mensal de cada categoria que tem orçamento, quanto já foi gasto, o percentual e o nível (ok, perto ou estourado). ${AVISO_CENTAVOS}`,
      inputSchema: { mes: mesSchema.describe("Mês no formato AAAA-MM") },
      annotations: SOMENTE_LEITURA,
    },
    comTratamentoDeErro(({ mes }) => respostaComDados(servico.statusDosOrcamentos(mes))),
  );

  servidor.registerTool(
    "o_que_pesou",
    {
      description: `Mostra o que fez um mês pesar mais que o costume: compara com a média dos 3 meses anteriores e lista categorias e cartões que passaram da média, compras novas e as maiores parcelas. ${AVISO_CENTAVOS}`,
      inputSchema: { mes: mesSchema.describe("Mês no formato AAAA-MM") },
      annotations: SOMENTE_LEITURA,
    },
    comTratamentoDeErro(({ mes }) => respostaComDados(servico.agravantes(mes))),
  );

  servidor.registerTool(
    "listar_categorias",
    {
      description: "Lista as categorias (id e nome). Use o id em `categoriaId` ao cadastrar uma compra.",
      annotations: SOMENTE_LEITURA,
    },
    comTratamentoDeErro(() => respostaComDados(servico.listarCategorias())),
  );

  servidor.registerTool(
    "listar_metas",
    {
      description: `Lista as metas de economia com quanto já foi guardado, quanto falta, o prazo e quanto guardar por mês. ${AVISO_CENTAVOS}`,
      annotations: SOMENTE_LEITURA,
    },
    comTratamentoDeErro(() => respostaComDados(servico.listarMetas())),
  );

  servidor.registerTool(
    "listar_parcelas",
    {
      description: `Lista as compras parceladas com valor da parcela, mês da última parcela e parcelas restantes. ${AVISO_CENTAVOS}`,
      annotations: SOMENTE_LEITURA,
    },
    comTratamentoDeErro(() => respostaComDados(servico.listarParcelas())),
  );

  servidor.registerTool(
    "simular_mudanca",
    {
      description: `Simula trocar um valor (renda ou gasto fixo, parcela de uma compra) ou comprar algo novo, e compara com a projeção atual. Não grava nada. ${AVISO_CENTAVOS}`,
      inputSchema: simulacaoSchema.shape,
      annotations: SOMENTE_LEITURA,
    },
    comTratamentoDeErro((entrada) => respostaComDados(servico.simularMudanca(simulacaoSchema.parse(entrada)))),
  );
}
