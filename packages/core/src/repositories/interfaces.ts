import type {
  Categoria,
  Compra,
  Conta,
  LancamentoFixo,
  OrigemPagamento,
  Pagamento,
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

export interface ConfiguracaoRepository {
  obterSaldoInicial(): SaldoInicial | undefined;
  salvarSaldoInicial(saldo: SaldoInicial): void;
}

export interface Repositorios {
  contas: Repositorio<Conta>;
  categorias: Repositorio<Categoria>;
  lancamentosFixos: Repositorio<LancamentoFixo>;
  compras: Repositorio<Compra>;
  recebiveis: Repositorio<Recebivel>;
  pagamentos: PagamentosRepository;
  configuracao: ConfiguracaoRepository;
  /** Roda tudo ou nada: se `fazer` lançar erro, nada é gravado. */
  transacao<T>(fazer: () => T): T;
}
