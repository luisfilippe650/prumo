import type {
  Categoria, Conta, LancamentoFixo, NovaCategoria, NovaCompra, NovaConta, NovoLancamentoFixo, NovoPagamento, NovoRecebivel,
  EntradaDeSimulacao, GastoDaCategoria, Pagamento, ParcelaDeCompra, Recebivel, RecebivelComParcelas, ResultadoDaCompra, ResumoMes, SaldoInicial, Simulacao,
} from "@financas/core";

declare global {
  interface Window {
    /** No app desktop, o Electron entrega o token de sessão por aqui. */
    financasApp?: { token: string };
  }
}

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
  gastosPorCategoria: (mes: string) => chamar<GastoDaCategoria[]>("GET", `/gastos-por-categoria/${mes}`),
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

  listarCategorias: () => chamar<Categoria[]>("GET", "/categorias"),
  criarCategoria: (categoria: NovaCategoria) => chamar<Categoria>("POST", "/categorias", categoria),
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

