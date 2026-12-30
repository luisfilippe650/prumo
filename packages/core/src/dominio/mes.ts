/** Mês no formato "AAAA-MM", por exemplo "2026-12". */
export type Mes = string;

const FORMATO_MES = /^\d{4}-(0[1-9]|1[0-2])$/;

export function ehMes(valor: string): boolean {
  return FORMATO_MES.test(valor);
}

function paraIndice(mes: Mes): number {
  const [ano, numero] = mes.split("-").map(Number);
  return ano * 12 + (numero - 1);
}

function deIndice(indice: number): Mes {
  const ano = Math.floor(indice / 12);
  const numero = (indice % 12) + 1;
  return `${ano}-${String(numero).padStart(2, "0")}`;
}

export function somarMeses(mes: Mes, quantidade: number): Mes {
  return deIndice(paraIndice(mes) + quantidade);
}

/** Quantos meses existem de `de` até `ate` (negativo se `ate` vier antes). */
export function diferencaEmMeses(de: Mes, ate: Mes): number {
  return paraIndice(ate) - paraIndice(de);
}

export function listarMeses(inicio: Mes, quantidade: number): Mes[] {
  return Array.from({ length: quantidade }, (_, i) => somarMeses(inicio, i));
}

export function mesDaData(data: Date): Mes {
  return deIndice(data.getFullYear() * 12 + data.getMonth());
}

/** Data de hoje no fuso do computador, como "AAAA-MM-DD". */
export function dataDeHoje(): string {
  const agora = new Date();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");
  return `${agora.getFullYear()}-${mes}-${dia}`;
}
