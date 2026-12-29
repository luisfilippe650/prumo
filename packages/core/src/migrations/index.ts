import { migracaoInicial } from "./001-inicial";
import { migracaoDeCategorias } from "./002-categorias";
import { migracaoDeMetas } from "./003-metas";

export interface Migracao {
  versao: number;
  sql: string;
}

/** Para mudar o banco, adicione uma migração nova no fim. Nunca edite uma que já foi lançada. */
export const migracoes: Migracao[] = [
  { versao: 1, sql: migracaoInicial },
  { versao: 2, sql: migracaoDeCategorias },
  { versao: 3, sql: migracaoDeMetas },
];
