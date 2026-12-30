import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import type { SemId } from "../../dominio/tipos";
import type { Repositorio } from "../interfaces";

const paraCamelCase = (texto: string) => texto.replace(/_([a-z])/g, (_, letra: string) => letra.toUpperCase());
const paraSnakeCase = (texto: string) => texto.replace(/[A-Z]/g, (letra) => `_${letra.toLowerCase()}`);

function linhaParaObjeto<T>(linha: Record<string, unknown>): T {
  return Object.fromEntries(Object.entries(linha).map(([coluna, valor]) => [paraCamelCase(coluna), valor])) as T;
}

/**
 * Repositório genérico de uma tabela. `campos` lista as propriedades gravadas
 * (tudo menos o id): só elas viram colunas no SQL, então nenhuma entrada de fora chega ao comando.
 */
export class RepositorioSqlite<T extends { id: number }> implements Repositorio<T> {
  constructor(
    protected readonly banco: DatabaseSync,
    private readonly tabela: string,
    private readonly campos: Array<keyof SemId<T> & string>,
  ) {}

  listar(): T[] {
    const linhas = this.banco.prepare(`SELECT * FROM ${this.tabela} ORDER BY id`).all();
    return linhas.map((linha) => linhaParaObjeto<T>(linha));
  }

  buscar(id: number): T | undefined {
    const linha = this.banco.prepare(`SELECT * FROM ${this.tabela} WHERE id = ?`).get(id);
    return linha ? linhaParaObjeto<T>(linha) : undefined;
  }

  criar(novo: SemId<T>): T {
    const colunas = this.campos.map(paraSnakeCase).join(", ");
    const interrogacoes = this.campos.map(() => "?").join(", ");
    const valores = this.campos.map((campo) => (novo[campo] ?? null) as SQLInputValue);
    const resultado = this.banco
      .prepare(`INSERT INTO ${this.tabela} (${colunas}) VALUES (${interrogacoes})`)
      .run(...valores);
    return { ...novo, id: Number(resultado.lastInsertRowid) } as unknown as T;
  }

  remover(id: number): void {
    this.banco.prepare(`DELETE FROM ${this.tabela} WHERE id = ?`).run(id);
  }
}
