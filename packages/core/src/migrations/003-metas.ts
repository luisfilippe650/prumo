export const migracaoDeMetas = `
CREATE TABLE metas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  valor_alvo_centavos INTEGER NOT NULL CHECK (valor_alvo_centavos > 0),
  prazo TEXT NOT NULL,
  guardado_centavos INTEGER NOT NULL DEFAULT 0 CHECK (guardado_centavos >= 0)
);
`;
