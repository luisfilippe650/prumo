import type {
  Categoria,
  Compra,
  Conta,
  LancamentoFixo,
  OrigemPagamento,
  Pagamento,
  Meta,
  Recebivel,
  SaldoInicial,
  SemId,
} from "../dominio/tipos";

export interface Repositorio<T extends { id: number }> {
  listar(): T[];
  buscar(id: number): T | undefined;
  criar(novo: SemId<T>): T;
  remover(id: number): void;
}

export interface PagamentosRepository extends Repositorio<Pagamento> {
  removerDaOrigem(origem: OrigemPagamento, origemId: number): void;
}

export interface MetasRepository extends Repositorio<Meta> {
  atualizarGuardado(id: number, guardadoCentavos: number): void;
}

export interface ConfiguracaoRepository {
  obterSaldoInicial(): SaldoInicial | undefined;
  salvarSaldoInicial(saldo: SaldoInicial): void;
  /** Preferências de tela (colunas, filtros, visões salvas), guardadas como texto JSON. */
  obterPreferencia(chave: string): string | undefined;
  salvarPreferencia(chave: string, valor: string): void;
}

export interface Repositorios {
  contas: Repositorio<Conta>;
  categorias: Repositorio<Categoria>;
  metas: MetasRepository;
  lancamentosFixos: Repositorio<LancamentoFixo>;
  compras: Repositorio<Compra>;
  recebiveis: Repositorio<Recebivel>;
  pagamentos: PagamentosRepository;
  configuracao: ConfiguracaoRepository;
  /** Roda tudo ou nada: se `fazer` lançar erro, nada é gravado. */
  transacao<T>(fazer: () => T): T;
}
