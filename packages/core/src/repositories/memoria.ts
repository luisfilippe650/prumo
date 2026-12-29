import type { Categoria, Compra, Conta, LancamentoFixo, Meta, OrigemPagamento, Pagamento, Recebivel, SaldoInicial, SemId } from "../dominio/tipos";
import type { MetasRepository, PagamentosRepository, Repositorio, Repositorios } from "./interfaces";

/** Repositórios em memória: servem para testar os services sem banco. */
class RepositorioMemoria<T extends { id: number }> implements Repositorio<T> {
  protected itens: T[] = [];
  private proximoId = 1;

  listar(): T[] {
    return structuredClone(this.itens);
  }

  buscar(id: number): T | undefined {
    return structuredClone(this.itens.find((item) => item.id === id));
  }

  criar(novo: SemId<T>): T {
    const item = { ...novo, id: this.proximoId++ } as unknown as T;
    this.itens.push(structuredClone(item));
    return item;
  }

  remover(id: number): void {
    this.itens = this.itens.filter((item) => item.id !== id);
  }
}

class PagamentosMemoria extends RepositorioMemoria<Pagamento> implements PagamentosRepository {
  removerDaOrigem(origem: OrigemPagamento, origemId: number): void {
    this.itens = this.itens.filter((p) => !(p.origem === origem && p.origemId === origemId));
  }
}

class MetasMemoria extends RepositorioMemoria<Meta> implements MetasRepository {
  atualizarGuardado(id: number, guardadoCentavos: number): void {
    this.itens = this.itens.map((meta) => (meta.id === id ? { ...meta, guardadoCentavos } : meta));
  }
}

export function criarRepositoriosEmMemoria(): Repositorios {
  let saldoInicial: SaldoInicial | undefined;
  const preferencias = new Map<string, string>();
  return {
    contas: new RepositorioMemoria<Conta>(),
    categorias: new RepositorioMemoria<Categoria>(),
    metas: new MetasMemoria(),
    lancamentosFixos: new RepositorioMemoria<LancamentoFixo>(),
    compras: new RepositorioMemoria<Compra>(),
    recebiveis: new RepositorioMemoria<Recebivel>(),
    pagamentos: new PagamentosMemoria(),
    configuracao: {
      obterSaldoInicial: () => saldoInicial,
      obterPreferencia: (chave) => preferencias.get(chave),
      salvarPreferencia: (chave, valor) => {
        preferencias.set(chave, valor);
      },
      salvarSaldoInicial: (saldo) => {
        saldoInicial = saldo;
      },
    },
    transacao: (fazer) => fazer(),
  };
}
