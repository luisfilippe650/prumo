/** Links e créditos mostrados na tela "Sobre" (e repetidos no README). */
export const SOBRE = {
  nome: "Prumo",
  lema: "Finanças pessoais, sempre no prumo.",
  autor: "Luis Filippe",
  github: "https://github.com/luisfilippe650",
  repositorio: "https://github.com/luisfilippe650/app_financias",
  // Preencha com o endereço do perfil (https://www.linkedin.com/in/...). Vazio, o link não aparece.
  linkedin: "",
  licenca: "MIT",
} as const;

export const CREDITOS: ReadonlyArray<{ nome: string; para: string }> = [
  { nome: "Electron", para: "janela e pacote para Ubuntu" },
  { nome: "React e Vite", para: "a tela" },
  { nome: "Fastify", para: "a API local" },
  { nome: "SQLite (node:sqlite)", para: "o banco de dados" },
  { nome: "Zod", para: "validação dos dados" },
  { nome: "Model Context Protocol", para: "a conexão com o Claude" },
  { nome: "Inter", para: "a fonte (licença OFL)" },
];
