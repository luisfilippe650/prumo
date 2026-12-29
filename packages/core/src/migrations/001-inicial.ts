export const migracaoInicial = `
CREATE TABLE contas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  dia_vencimento INTEGER NOT NULL CHECK (dia_vencimento BETWEEN 1 AND 31)
);

CREATE TABLE lancamentos_fixos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('renda', 'gasto')),
  valor_centavos INTEGER NOT NULL CHECK (valor_centavos > 0),
  mes_inicio TEXT NOT NULL,
  mes_fim TEXT
);

CREATE TABLE compras (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conta_id INTEGER NOT NULL REFERENCES contas(id),
  descricao TEXT NOT NULL,
  valor_parcela_centavos INTEGER NOT NULL CHECK (valor_parcela_centavos > 0),
  total_parcelas INTEGER NOT NULL CHECK (total_parcelas >= 1),
  primeiro_mes TEXT NOT NULL
);

CREATE TABLE recebiveis (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pessoa TEXT NOT NULL,
  descricao TEXT NOT NULL,
  valor_parcela_centavos INTEGER NOT NULL CHECK (valor_parcela_centavos >= 0),
  total_parcelas INTEGER NOT NULL CHECK (total_parcelas >= 1),
  primeiro_mes TEXT NOT NULL,
  compra_id INTEGER REFERENCES compras(id)
);

CREATE TABLE pagamentos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  origem TEXT NOT NULL CHECK (origem IN ('compra', 'recebivel')),
  origem_id INTEGER NOT NULL,
  mes TEXT NOT NULL,
  valor_centavos INTEGER NOT NULL,
  data TEXT NOT NULL,
  UNIQUE (origem, origem_id, mes)
);

CREATE TABLE configuracao (
  chave TEXT PRIMARY KEY,
  valor TEXT NOT NULL
);
`;
