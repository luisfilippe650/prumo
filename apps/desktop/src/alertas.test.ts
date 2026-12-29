import { describe, expect, it } from "vitest";
import { ALERTAS_PADRAO, alertasPendentes, validarAlertas } from "./alertas";

const ligado = { ...ALERTAS_PADRAO, ligado: true };
const situacao = (comprometidoPercentual: number | null, sobraCentavos = 1000) => ({ mes: "2026-12", comprometidoPercentual, sobraCentavos });

describe("alertas de gasto", () => {
  it("vem desligado por padrão e não avisa nada", () => {
    expect(alertasPendentes(situacao(150, -5), ALERTAS_PADRAO, [], "pt")).toEqual([]);
  });

  it("avisa ao passar de um limite e não repete no mesmo mês", () => {
    const [alerta] = alertasPendentes(situacao(82), ligado, [], "pt");
    expect(alerta.texto).toContain("80%");
    expect(alertasPendentes(situacao(85), ligado, alerta.marcar, "pt")).toEqual([]);
  });

  it("passando de vários limites de uma vez, avisa só o maior e dá os outros como vistos", () => {
    const alertas = alertasPendentes(situacao(105), ligado, [], "pt");
    expect(alertas).toHaveLength(1);
    expect(alertas[0].texto).toContain("100%");
    expect(alertas[0].marcar).toEqual(["2026-12:limite:80", "2026-12:limite:100"]);
  });

  it("avisa de novo quando chega ao limite seguinte", () => {
    const vistos = ["2026-12:limite:80"];
    expect(alertasPendentes(situacao(101), ligado, vistos, "pt")[0].texto).toContain("100%");
  });

  it("avisa quando o mês fecha no vermelho, uma vez só, e em inglês quando pedido", () => {
    const [alerta] = alertasPendentes(situacao(null, -1), ligado, [], "en");
    expect(alerta.titulo).toBe("Prumo: month in the red");
    expect(alertasPendentes(situacao(null, -1), ligado, alerta.marcar, "en")).toEqual([]);
    expect(alertasPendentes(situacao(null, -1), { ...ligado, avisarSobraNegativa: false }, [], "pt")).toEqual([]);
  });

  it("valida a configuração guardada", () => {
    expect(validarAlertas(null)).toEqual(ALERTAS_PADRAO);
    expect(validarAlertas({ ligado: true, avisarEm: [100, 55, 70, 70], avisarSobraNegativa: "sim" })).toEqual({ ligado: true, avisarEm: [70, 100], avisarSobraNegativa: true });
  });
});
