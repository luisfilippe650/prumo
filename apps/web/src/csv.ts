import type { Centavos } from "@financas/core";

type Celula = string | number;

/** 123456 vira "1234,56", sem símbolo, para a planilha entender como número. */
export function centavosParaPlanilha(centavos: Centavos): string {
  const sinal = centavos < 0 ? "-" : "";
  const absoluto = Math.abs(centavos);
  return `${sinal}${Math.floor(absoluto / 100)},${String(absoluto % 100).padStart(2, "0")}`;
}

/**
 * CSV para planilhas em português: separador ";" e BOM no início (o Excel e o LibreOffice
 * acertam os acentos). Textos que começam com = + - @ ganham um apóstrofo, para a planilha
 * não executá-los como fórmula.
 */
export function paraCsv(cabecalho: string[], linhas: Celula[][]): string {
  const proteger = (texto: string) => (/^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto);
  const escapar = (celula: Celula) => {
    const texto = typeof celula === "number" ? String(celula) : proteger(celula);
    return /[";\n\r]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
  };
  const todas = [cabecalho, ...linhas];
  return `\uFEFF${todas.map((linha) => linha.map(escapar).join(";")).join("\r\n")}\r\n`;
}
