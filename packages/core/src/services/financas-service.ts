import type { ConsultaDeProjecao, GuardarNaMeta, NovaMeta, EntradaDeSimulacao, NovaCategoria, NovaCompra, NovaConta, NovoLancamentoFixo, NovoPagamento, NovoRecebivel } from "../dtos/entradas";
import type { Mes } from "../dominio/mes";
import type { Categoria, Centavos, Compra, Conta, DadosFinanceiros, LancamentoFixo, Pagamento, Parcelado, Recebivel, SaldoInicial } from "../dominio/tipos";
import { ErroDeNegocio } from "../erros";
import type { Repositorios } from "../repositories/interfaces";
import { dividirParcela } from "./divisao";
import { parcelaFoiPaga, parcelasComStatus, resumirSituacao, type ParcelaComStatus, type SituacaoDoRecebivel } from "./pagamentos";
import { progressoDaMeta, type MetaComProgresso } from "./metas";
import { faturasPorConta, type FaturaDaConta } from "./faturas-por-conta";
import { diasRestantesNoMes, livrePorDia, type PainelDoMes } from "./painel";
import { gastosPorCategoria, type GastoDaCategoria } from "./gastos-por-categoria";
import { mesDaUltimaParcela, numeroDaParcela, parcelasRestantes } from "./parcelas";
import { projetar, resumoDoMes, type ResumoMes } from "./projecao";
import { agravantes, saudeFinanceira, type Agravantes, type SaudeFinanceira } from "./saude";
import { sugestoes, type Sugestao } from "./sugestoes";
import { CHAVE_DOS_ORCAMENTOS, statusDosOrcamentos, type Orcamentos, type StatusDoOrcamento } from "./orcamentos";
import { simular, type Simulacao } from "./simulacao";

export interface ParcelaDeCompra {
  compraId: number;
  contaId: number;
  descricao: string;
  conta: string;
  categoria: string | null;
  valorParcelaCentavos: Centavos;
  totalParcelas: number;
  primeiroMes: Mes;
  ultimoMes: Mes;
  /** Número da parcela que cai no mês atual; null se a compra ainda não começou ou já terminou. */
  parcelaAtual: number | null;
  parcelasRestantes: number;
}

export interface RecebivelComParcelas extends Recebivel {
  ultimoMes: Mes;
  parcelas: ParcelaComStatus[];
  situacaoGeral: SituacaoDoRecebivel;
}

export interface ResultadoDaCompra {
  compra: Compra;
  recebivel: Recebivel | null;
}

/**
 * Porta de entrada das regras do app. A API e o servidor MCP chamam só esta classe,
 * então cada regra existe em um único lugar.
 * `hoje` devolve a data de hoje como "AAAA-MM-DD" (injetada para os testes controlarem o tempo).
 */
export class FinancasService {
  constructor(
    private readonly repos: Repositorios,
    private readonly hoje: () => string,
  ) {}

  // ---- Consultas ----

  resumoDoMes(mes: Mes): ResumoMes {
    return resumoDoMes(this.carregarDados(), mes, this.mesAtual());
  }

  projetarMeses(consulta: ConsultaDeProjecao): ResumoMes[] {
    const mesInicial = consulta.mesInicial ?? this.mesAtual();
    return projetar(this.carregarDados(), mesInicial, consulta.quantidade, this.mesAtual());
  }

  faturasPorConta(mes: Mes): FaturaDaConta[] {
    return faturasPorConta(this.carregarDados(), this.repos.contas.listar(), mes);
  }

  painelDoMes(agora: Date): PainelDoMes {
    const mes = this.mesAtual();
    const resumo = this.resumoDoMes(mes);
    return {
      atualizadoEm: agora.toISOString(),
      mes,
      sobraCentavos: resumo.sobra,
      acumuladoCentavos: resumo.acumulado,
      recebiveisAtrasadosCentavos: resumo.recebiveisAtrasados,
      rendasCentavos: resumo.rendas,
      faturasCentavos: resumo.faturas,
      gastosCentavos: resumo.faturas + resumo.gastosFixos,
      diasRestantes: diasRestantesNoMes(agora),
      livrePorDiaCentavos: livrePorDia(resumo.sobra, agora),
      orcamentoMaisApertado: this.maisApertado(mes),
      cartoes: this.faturasPorConta(mes).map(({ nome, diaVencimento, faturaCentavos, pendenteCentavos }) => ({ nome, diaVencimento, faturaCentavos, pendenteCentavos })),
    };
  }

  private maisApertado(mes: Mes): PainelDoMes["orcamentoMaisApertado"] {
    const primeiro = this.statusDosOrcamentos(mes)[0]; // já vêm do mais perto de estourar para o mais folgado
    return primeiro ? { nome: primeiro.nome, gastoCentavos: primeiro.gastoCentavos, limiteCentavos: primeiro.limiteCentavos, percentual: primeiro.percentual } : null;
  }

  gastosPorCategoria(mes: Mes): GastoDaCategoria[] {
    return gastosPorCategoria(this.carregarDados(), this.repos.categorias.listar(), mes);
  }

  saudeFinanceira(mes: Mes): SaudeFinanceira {
    return saudeFinanceira(this.carregarDados(), mes, this.mesAtual());
  }

  sugestoes(mes: Mes): Sugestao[] {
    return sugestoes(this.carregarDados(), this.repos.categorias.listar(), this.repos.contas.listar(), mes, this.mesAtual());
  }

  agravantes(mes: Mes): Agravantes {
    return agravantes(this.carregarDados(), this.repos.categorias.listar(), this.repos.contas.listar(), mes, this.mesAtual());
  }

  listarParcelas(): ParcelaDeCompra[] {
    const nomesDasContas = new Map(this.repos.contas.listar().map((c) => [c.id, c.nome]));
    const nomesDasCategorias = new Map(this.repos.categorias.listar().map((c) => [c.id, c.nome]));
    return this.repos.compras.listar().map((compra) => ({
      compraId: compra.id,
      contaId: compra.contaId,
      descricao: compra.descricao,
      conta: nomesDasContas.get(compra.contaId) ?? "",
      categoria: compra.categoriaId === null ? null : (nomesDasCategorias.get(compra.categoriaId) ?? null),
      valorParcelaCentavos: compra.valorParcelaCentavos,
      totalParcelas: compra.totalParcelas,
      primeiroMes: compra.primeiroMes,
      ultimoMes: mesDaUltimaParcela(compra),
      parcelaAtual: numeroDaParcela(compra, this.mesAtual()),
      parcelasRestantes: parcelasRestantes(compra, this.mesAtual()),
    }));
  }

  listarRecebiveis(): RecebivelComParcelas[] {
    const pagamentos = this.repos.pagamentos.listar();
    return this.repos.recebiveis.listar().map((recebivel) => {
      const parcelas = parcelasComStatus(recebivel, "recebivel", pagamentos, this.mesAtual());
      return {
        ...recebivel,
        ultimoMes: mesDaUltimaParcela(recebivel),
        parcelas,
        situacaoGeral: resumirSituacao(parcelas, recebivel.valorParcelaCentavos),
      };
    });
  }

  simularMudanca(entrada: EntradaDeSimulacao): Simulacao {
    const mesInicial = entrada.mesInicial ?? this.mesAtual();
    return simular(this.carregarDados(), entrada.mudanca, mesInicial, entrada.quantidade, this.mesAtual());
  }

  listarOrcamentos(): Orcamentos {
    return (this.obterPreferencia(CHAVE_DOS_ORCAMENTOS) as Orcamentos | null) ?? {};
  }

  /** Define o limite mensal de uma categoria; `null` tira o limite. */
  definirOrcamento(categoriaId: number, valorCentavos: Centavos | null): Orcamentos {
    this.exigir(this.repos.categorias.buscar(categoriaId), "Categoria não encontrada");
    const { [String(categoriaId)]: _removido, ...resto } = this.listarOrcamentos();
    const novos = valorCentavos === null ? resto : { ...resto, [String(categoriaId)]: valorCentavos };
    this.salvarPreferencia(CHAVE_DOS_ORCAMENTOS, novos);
    return novos;
  }

  statusDosOrcamentos(mes: Mes): StatusDoOrcamento[] {
    return statusDosOrcamentos(this.listarOrcamentos(), this.repos.categorias.listar(), this.gastosPorCategoria(mes));
  }

  // ---- Cadastros que mexem em dinheiro ----

  cadastrarCompra(entrada: NovaCompra): ResultadoDaCompra {
    return this.repos.transacao(() => {
      this.exigir(this.repos.contas.buscar(entrada.contaId), "Conta não encontrada");
      this.exigirCategoriaSeInformada(entrada.categoriaId);
      const { divisao, ...dadosDaCompra } = entrada;
      const compra = this.repos.compras.criar(dadosDaCompra);
      const recebivel = divisao
        ? this.repos.recebiveis.criar({
            pessoa: divisao.pessoa,
            descricao: compra.descricao,
            valorParcelaCentavos: dividirParcela(compra.valorParcelaCentavos).outraPessoa,
            totalParcelas: compra.totalParcelas,
            primeiroMes: compra.primeiroMes,
            compraId: compra.id,
          })
        : null;
      return { compra, recebivel };
    });
  }

  cadastrarRecebivel(entrada: NovoRecebivel): Recebivel {
    return this.repos.recebiveis.criar({ ...entrada, compraId: null });
  }

  registrarPagamento(entrada: NovoPagamento): Pagamento {
    const item = this.buscarParcelado(entrada.origem, entrada.origemId);
    if (numeroDaParcela(item, entrada.mes) === null) {
      throw new ErroDeNegocio("invalido", `Não há parcela em ${entrada.mes}`);
    }
    if (parcelaFoiPaga(this.repos.pagamentos.listar(), entrada.origem, entrada.origemId, entrada.mes)) {
      throw new ErroDeNegocio("invalido", `A parcela de ${entrada.mes} já foi registrada como paga`);
    }
    return this.repos.pagamentos.criar({
      origem: entrada.origem,
      origemId: entrada.origemId,
      mes: entrada.mes,
      valorCentavos: entrada.valorCentavos ?? item.valorParcelaCentavos,
      data: entrada.data ?? this.hoje(),
    });
  }

  // ---- Cadastros simples ----

  listarContas(): Conta[] {
    return this.repos.contas.listar();
  }

  criarConta(entrada: NovaConta): Conta {
    return this.repos.contas.criar(entrada);
  }

  removerConta(id: number): void {
    const temCompras = this.repos.compras.listar().some((c) => c.contaId === id);
    if (temCompras) throw new ErroDeNegocio("invalido", "Remova as compras dessa conta antes de apagá-la");
    this.exigir(this.repos.contas.buscar(id), "Conta não encontrada");
    this.repos.contas.remover(id);
  }

  listarCategorias(): Categoria[] {
    return this.repos.categorias.listar();
  }

  criarCategoria(entrada: NovaCategoria): Categoria {
    const jaExiste = this.repos.categorias.listar().some((c) => c.nome.toLowerCase() === entrada.nome.toLowerCase());
    if (jaExiste) throw new ErroDeNegocio("invalido", `Já existe a categoria "${entrada.nome}"`);
    return this.repos.categorias.criar(entrada);
  }

  removerCategoria(id: number): void {
    this.exigir(this.repos.categorias.buscar(id), "Categoria não encontrada");
    const emUso =
      this.repos.compras.listar().some((c) => c.categoriaId === id) ||
      this.repos.lancamentosFixos.listar().some((l) => l.categoriaId === id);
    if (emUso) throw new ErroDeNegocio("invalido", "Há compras ou gastos usando essa categoria");
    this.repos.categorias.remover(id);
  }

  listarMetas(): MetaComProgresso[] {
    const mesAtual = this.mesAtual();
    return this.repos.metas.listar().map((meta) => progressoDaMeta(meta, mesAtual));
  }

  criarMeta(entrada: NovaMeta): MetaComProgresso {
    if (entrada.guardadoCentavos > entrada.valorAlvoCentavos) {
      throw new ErroDeNegocio("invalido", "O valor guardado não pode passar do valor da meta");
    }
    return progressoDaMeta(this.repos.metas.criar(entrada), this.mesAtual());
  }

  /** "Guardei R$ X": soma o valor ao que já estava guardado. */
  guardarNaMeta(id: number, entrada: GuardarNaMeta): MetaComProgresso {
    const meta = this.exigir(this.repos.metas.buscar(id), "Meta não encontrada");
    this.repos.metas.atualizarGuardado(id, meta.guardadoCentavos + entrada.valorCentavos);
    return progressoDaMeta({ ...meta, guardadoCentavos: meta.guardadoCentavos + entrada.valorCentavos }, this.mesAtual());
  }

  removerMeta(id: number): void {
    this.exigir(this.repos.metas.buscar(id), "Meta não encontrada");
    this.repos.metas.remover(id);
  }

  listarLancamentosFixos(): LancamentoFixo[] {
    return this.repos.lancamentosFixos.listar();
  }

  criarLancamentoFixo(entrada: NovoLancamentoFixo): LancamentoFixo {
    if (entrada.tipo === "renda" && entrada.categoriaId !== null) {
      throw new ErroDeNegocio("invalido", "Só gastos têm categoria");
    }
    this.exigirCategoriaSeInformada(entrada.categoriaId);
    return this.repos.lancamentosFixos.criar(entrada);
  }

  removerLancamentoFixo(id: number): void {
    this.exigir(this.repos.lancamentosFixos.buscar(id), "Lançamento não encontrado");
    this.repos.lancamentosFixos.remover(id);
  }

  listarPagamentos(): Pagamento[] {
    return this.repos.pagamentos.listar();
  }

  desfazerPagamento(id: number): void {
    this.exigir(this.repos.pagamentos.buscar(id), "Pagamento não encontrado");
    this.repos.pagamentos.remover(id);
  }

  removerCompra(id: number): void {
    this.repos.transacao(() => {
      this.exigir(this.repos.compras.buscar(id), "Compra não encontrada");
      const divididos = this.repos.recebiveis.listar().filter((r) => r.compraId === id);
      divididos.forEach((r) => this.removerRecebivel(r.id));
      this.repos.pagamentos.removerDaOrigem("compra", id);
      this.repos.compras.remover(id);
    });
  }

  removerRecebivel(id: number): void {
    this.repos.transacao(() => {
      this.exigir(this.repos.recebiveis.buscar(id), "Valor a receber não encontrado");
      this.repos.pagamentos.removerDaOrigem("recebivel", id);
      this.repos.recebiveis.remover(id);
    });
  }

  obterSaldoInicial(): SaldoInicial | null {
    return this.repos.configuracao.obterSaldoInicial() ?? null;
  }

  definirSaldoInicial(saldo: SaldoInicial): SaldoInicial {
    this.repos.configuracao.salvarSaldoInicial(saldo);
    return saldo;
  }

  obterPreferencia(chave: string): unknown {
    const texto = this.repos.configuracao.obterPreferencia(chave);
    return texto === undefined ? null : JSON.parse(texto);
  }

  salvarPreferencia(chave: string, valor: unknown): void {
    this.repos.configuracao.salvarPreferencia(chave, JSON.stringify(valor));
  }

  // ---- Apoio interno ----

  private mesAtual(): Mes {
    return this.hoje().slice(0, 7);
  }

  private carregarDados(): DadosFinanceiros {
    return {
      lancamentosFixos: this.repos.lancamentosFixos.listar(),
      compras: this.repos.compras.listar(),
      recebiveis: this.repos.recebiveis.listar(),
      pagamentos: this.repos.pagamentos.listar(),
      saldoInicial: this.repos.configuracao.obterSaldoInicial() ?? { mes: this.mesAtual(), valorCentavos: 0 },
    };
  }

  private buscarParcelado(origem: NovoPagamento["origem"], id: number): Parcelado {
    const item = origem === "compra" ? this.repos.compras.buscar(id) : this.repos.recebiveis.buscar(id);
    return this.exigir(item, origem === "compra" ? "Compra não encontrada" : "Valor a receber não encontrado");
  }

  private exigirCategoriaSeInformada(categoriaId: number | null): void {
    if (categoriaId !== null) this.exigir(this.repos.categorias.buscar(categoriaId), "Categoria não encontrada");
  }

  private exigir<T>(valor: T | undefined, mensagemSeFaltar: string): T {
    if (valor === undefined) throw new ErroDeNegocio("nao_encontrado", mensagemSeFaltar);
    return valor;
  }
}
