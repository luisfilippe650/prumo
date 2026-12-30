export const migracaoDeCategorias = `
CREATE TABLE categorias (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL UNIQUE COLLATE NOCASE
);

ALTER TABLE compras ADD COLUMN categoria_id INTEGER REFERENCES categorias(id);
ALTER TABLE lancamentos_fixos ADD COLUMN categoria_id INTEGER REFERENCES categorias(id);
`;
