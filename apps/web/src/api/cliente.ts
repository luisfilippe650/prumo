import type {
  Categoria, Conta, FaturaDaConta, LancamentoFixo, MetaComProgresso, NovaCategoria, NovaMeta, NovaCompra, NovaConta, NovoLancamentoFixo, NovoPagamento, NovoRecebivel,
  Agravantes, Orcamentos, StatusDoOrcamento, Sugestao, EntradaDeSimulacao, GastoDaCategoria, SaudeFinanceira, Pagamento, ParcelaDeCompra, Recebivel, RecebivelComParcelas, ResultadoDaCompra, ResumoMes, SaldoInicial, Simulacao,
} from "@financas/core";

const token = window.financasApp?.token ?? import.meta.env.VITE_API_TOKEN ?? "dev";

export class ErroDaApi extends Error {}

async function chamar<T>(metodo: string, caminho: string, corpo?: unknown): Promise<T> {
  const resposta = await fetch(caminho, {
    method: metodo,
    headers: { authorization: `Bearer ${token}`, ...(corpo ? { "content-type": "application/json" } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  if (resposta.status === 204) return undefined as T;
  const json = await resposta.json();
  if (!resposta.ok) throw new ErroDaApi(descreverErro(json.erro));
  return json as T;
}

function descreverErro(erro?: { mensagem?: string; detalhes?: Array<{ message: string }> }): string {
  const detalhe = erro?.detalhes?.[0]?.message;
  return [erro?.mensagem ?? "Erro desconhecido", detalhe].filter(Boolean).join(": ");
}

export const api = {
  resumoDoMes: (mes: string) => chamar<ResumoMes>("GET", `/resumo/${mes}`),
  faturasPorConta: (mes: string) => chamar<FaturaDaConta[]>("GET", `/faturas-por-conta/${mes}`),
  gastosPorCategoria: (mes: string) => chamar<GastoDaCategoria[]>("GET", `/gastos-por-categoria/${mes}`),
  saude: (mes: string) => chamar<SaudeFinanceira>("GET", `/saude/${mes}`),
  sugestoes: (mes: string) => chamar<Sugestao[]>("GET", `/sugestoes/${mes}`),
  agravantes: (mes: string) => chamar<Agravantes>("GET", `/agravantes/${mes}`),
  projecao: (quantidade: number, mesInicial?: string) =>
    chamar<ResumoMes[]>("GET", `/projecao?quantidade=${quantidade}${mesInicial ? `&mesInicial=${mesInicial}` : ""}`),

  simular: (entrada: EntradaDeSimulacao) => chamar<Simulacao>("POST", "/simulacoes", entrada),

  listarParcelas: () => chamar<ParcelaDeCompra[]>("GET", "/compras"),
  cadastrarCompra: (compra: NovaCompra) => chamar<ResultadoDaCompra>("POST", "/compras", compra),
  removerCompra: (id: number) => chamar<void>("DELETE", `/compras/${id}`),

  listarRecebiveis: () => chamar<RecebivelComParcelas[]>("GET", "/recebiveis"),
  cadastrarRecebivel: (recebivel: NovoRecebivel) => chamar<Recebivel>("POST", "/recebiveis", recebivel),
  removerRecebivel: (id: number) => chamar<void>("DELETE", `/recebiveis/${id}`),

  listarPagamentos: () => chamar<Pagamento[]>("GET", "/pagamentos"),
  registrarPagamento: (pagamento: NovoPagamento) => chamar<Pagamento>("POST", "/pagamentos", pagamento),
  desfazerPagamento: (id: number) => chamar<void>("DELETE", `/pagamentos/${id}`),

  obterPreferencia: <T>(chave: string) => chamar<T | null>("GET", `/preferencias/${chave}`),
  salvarPreferencia: (chave: string, valor: unknown) => chamar<void>("PUT", `/preferencias/${chave}`, valor),
  listarMetas: () => chamar<MetaComProgresso[]>("GET", "/metas"),
  criarMeta: (meta: Omit<NovaMeta, "guardadoCentavos"> & { guardadoCentavos?: number }) => chamar<MetaComProgresso>("POST", "/metas", meta),
  guardarNaMeta: (id: number, valorCentavos: number) => chamar<MetaComProgresso>("POST", `/metas/${id}/guardar`, { valorCentavos }),
  removerMeta: (id: number) => chamar<void>("DELETE", `/metas/${id}`),
  listarCategorias: () => chamar<Categoria[]>("GET", "/categorias"),
  criarCategoria: (categoria: NovaCategoria) => chamar<Categoria>("POST", "/categorias", categoria),
  listarOrcamentos: () => chamar<Orcamentos>("GET", "/orcamentos"),
  definirOrcamento: (categoriaId: number, valorCentavos: number | null) => chamar<Orcamentos>("PUT", `/categorias/${categoriaId}/orcamento`, { valorCentavos }),
  orcamentosDoMes: (mes: string) => chamar<StatusDoOrcamento[]>("GET", `/orcamentos/${mes}`),
  removerCategoria: (id: number) => chamar<void>("DELETE", `/categorias/${id}`),

  listarContas: () => chamar<Conta[]>("GET", "/contas"),
  criarConta: (conta: NovaConta) => chamar<Conta>("POST", "/contas", conta),
  removerConta: (id: number) => chamar<void>("DELETE", `/contas/${id}`),

  listarLancamentosFixos: () => chamar<LancamentoFixo[]>("GET", "/lancamentos-fixos"),
  criarLancamentoFixo: (lancamento: NovoLancamentoFixo) => chamar<LancamentoFixo>("POST", "/lancamentos-fixos", lancamento),
  removerLancamentoFixo: (id: number) => chamar<void>("DELETE", `/lancamentos-fixos/${id}`),

  obterSaldoInicial: () => chamar<SaldoInicial | null>("GET", "/saldo-inicial"),
  definirSaldoInicial: (saldo: SaldoInicial) => chamar<SaldoInicial>("PUT", "/saldo-inicial", saldo),
};

