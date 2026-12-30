import type { Centavos } from "../dominio/tipos";

/** Uma linha de extrato ou fatura. Negativo é dinheiro que saiu, positivo é dinheiro que entrou. */
export interface LinhaDeExtrato {
  /** AAAA-MM-DD */
  data: string;
  descricao: string;
  valorCentavos: Centavos;
}

const MAXIMO_DE_LINHAS = 5000;

/** Lê um extrato em OFX ou CSV (decide pelo conteúdo). Devolve [] se não reconhecer nada. */
export function lerExtrato(conteudo: string): LinhaDeExtrato[] {
  const texto = conteudo.replace(/^\uFEFF/, "");
  const linhas = /<STMTTRN>/i.test(texto) ? lerOfx(texto) : lerCsv(texto);
  return linhas.slice(0, MAXIMO_DE_LINHAS);
}

/** "1.234,56", "1,234.56", "-59,9", "R$ 10,00", "(25,00)" → centavos. null se não for número. */
export function valorParaCentavos(bruto: string): Centavos | null {
  let texto = bruto.replace(/R\$|\s/g, "");
  let negativo = false;
  if (/^\(.*\)$/.test(texto)) {
    negativo = true;
    texto = texto.slice(1, -1);
  }
  if (texto.startsWith("-")) {
    negativo = !negativo;
    texto = texto.slice(1);
  } else if (texto.startsWith("+")) texto = texto.slice(1);
  if (!/^[\d.,]+$/.test(texto) || !/\d/.test(texto)) return null;

  const posicaoDoDecimal = Math.max(texto.lastIndexOf("."), texto.lastIndexOf(","));
  // "1.234" ou "1,234.567" só com um tipo de separador e grupos de três dígitos é milhar; fora isso o último separador marca os centavos.
  const ehMilhar = /^\d{1,3}([.,]\d{3})+$/.test(texto) && new Set(texto.match(/[.,]/g)).size === 1;
  const semCentavos = posicaoDoDecimal === -1 || ehMilhar;
  const inteiro = (semCentavos ? texto : texto.slice(0, posicaoDoDecimal)).replace(/[.,]/g, "");
  const decimal = semCentavos ? "" : texto.slice(posicaoDoDecimal + 1);
  if (decimal.length > 2) return null;
  const centavos = Number(inteiro) * 100 + Number(decimal.padEnd(2, "0"));
  return negativo ? -centavos : centavos;
}

function dataParaIso(bruta: string): string | null {
  const texto = bruta.trim();
  let partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto);
  if (partes) return dataValida(partes[1], partes[2], partes[3]);
  partes = /^(\d{2})[/.-](\d{2})[/.-](\d{4})/.exec(texto);
  if (partes) return dataValida(partes[3], partes[2], partes[1]);
  partes = /^(\d{4})(\d{2})(\d{2})/.exec(texto);
  return partes ? dataValida(partes[1], partes[2], partes[3]) : null;
}

function dataValida(ano: string, mes: string, dia: string): string | null {
  return Number(mes) >= 1 && Number(mes) <= 12 && Number(dia) >= 1 && Number(dia) <= 31 ? `${ano}-${mes}-${dia}` : null;
}

function lerOfx(texto: string): LinhaDeExtrato[] {
  const campo = (bloco: string, nome: string) => new RegExp(`<${nome}>([^<\\r\\n]*)`, "i").exec(bloco)?.[1].trim();
  const resultado: LinhaDeExtrato[] = [];
  for (const bloco of texto.split(/<STMTTRN>/i).slice(1)) {
    const data = dataParaIso(campo(bloco, "DTPOSTED") ?? "");
    const valorCentavos = valorParaCentavos(campo(bloco, "TRNAMT") ?? "");
    const descricao = limparDescricao(campo(bloco, "MEMO") || campo(bloco, "NAME") || "");
    if (data && valorCentavos !== null && valorCentavos !== 0 && descricao) resultado.push({ data, descricao, valorCentavos });
  }
  return resultado;
}

function dividirLinhaCsv(linha: string, separador: string): string[] {
  const celulas: string[] = [];
  let atual = "";
  let entreAspas = false;
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i];
    if (c === '"') {
      if (entreAspas && linha[i + 1] === '"') {
        atual += '"';
        i++;
      } else entreAspas = !entreAspas;
    } else if (c === separador && !entreAspas) {
      celulas.push(atual);
      atual = "";
    } else atual += c;
  }
  celulas.push(atual);
  return celulas.map((c) => c.trim());
}

const NOMES_DA_DATA = ["data lançamento", "data lancamento", "data", "date", "release_date", "dt"];
// Do mais específico ao mais genérico: "descrição" do Inter vale mais que "histórico" ("Compra no débito").
const NOMES_DA_DESCRICAO = ["descrição", "descricao", "description", "title", "título", "titulo", "estabelecimento", "lançamento", "lancamento", "memo", "histórico", "historico", "transaction_type"];
const NOMES_DO_VALOR = ["valor", "amount", "value", "quantia", "transaction_net_amount"];
const NOMES_DA_ENTRADA = ["entrada", "crédito", "credito", "créditos", "creditos"];
const NOMES_DA_SAIDA = ["saída", "saida", "débito", "debito", "débitos", "debitos"];

/** Índice da primeira coluna que combina com o candidato de maior prioridade (nome igual, ou começando com ele). */
function acharColuna(nomes: string[], candidatos: string[]): number {
  for (const candidato of candidatos) {
    const i = nomes.findIndex((n) => n === candidato || n.startsWith(`${candidato} `) || n.startsWith(`${candidato}(`) || n.startsWith(`${candidato}_`));
    if (i >= 0) return i;
  }
  return -1;
}

interface ColunasDoCsv {
  data: number;
  descricao: number;
  valor: number;
  entrada: number;
  saida: number;
}

function acharColunas(cabecalho: string[]): ColunasDoCsv | null {
  const nomes = cabecalho.map((n) => n.toLowerCase().trim());
  const colunas = {
    data: acharColuna(nomes, NOMES_DA_DATA),
    descricao: acharColuna(nomes, NOMES_DA_DESCRICAO),
    valor: acharColuna(nomes, NOMES_DO_VALOR),
    entrada: acharColuna(nomes, NOMES_DA_ENTRADA),
    saida: acharColuna(nomes, NOMES_DA_SAIDA),
  };
  const temValor = colunas.valor >= 0 || (colunas.entrada >= 0 && colunas.saida >= 0);
  return colunas.data >= 0 && colunas.descricao >= 0 && temValor ? colunas : null;
}

function separadorDaLinha(linha: string): string {
  return [";", "\t", ","].map((s) => [s, linha.split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0];
}

/** Alguns bancos escrevem título e saldo antes da tabela; procura o cabeçalho nas primeiras linhas. */
function lerCsv(texto: string): LinhaDeExtrato[] {
  const linhas = texto.split(/\r?\n/).filter((l) => l.trim() !== "");
  for (let inicio = 0; inicio < Math.min(linhas.length, 15); inicio++) {
    const separador = separadorDaLinha(linhas[inicio]);
    const colunas = acharColunas(dividirLinhaCsv(linhas[inicio], separador));
    if (colunas) return lerLinhasDoCsv(linhas.slice(inicio + 1), separador, colunas);
  }
  return [];
}

/** Valor da linha: uma coluna só (com sinal) ou duas (entrada e saída; a saída vira negativa). */
function valorDaLinha(celulas: string[], colunas: ColunasDoCsv): Centavos | null {
  if (colunas.valor >= 0) return valorParaCentavos(celulas[colunas.valor] ?? "");
  const entrada = valorParaCentavos(celulas[colunas.entrada] ?? "") ?? 0;
  const saida = valorParaCentavos(celulas[colunas.saida] ?? "") ?? 0;
  return entrada - Math.abs(saida);
}

function lerLinhasDoCsv(linhas: string[], separador: string, colunas: ColunasDoCsv): LinhaDeExtrato[] {
  const resultado: LinhaDeExtrato[] = [];
  for (const linha of linhas) {
    const celulas = dividirLinhaCsv(linha, separador);
    const data = dataParaIso(celulas[colunas.data] ?? "");
    const valorCentavos = valorDaLinha(celulas, colunas);
    const descricao = limparDescricao(celulas[colunas.descricao] ?? "");
    if (data && valorCentavos !== null && valorCentavos !== 0 && descricao) resultado.push({ data, descricao, valorCentavos });
  }
  return resultado;
}

/** Tira espaços repetidos e corta no tamanho que o app aceita para uma descrição. */
function limparDescricao(texto: string): string {
  return texto.replace(/\s+/g, " ").trim().slice(0, 120);
}
