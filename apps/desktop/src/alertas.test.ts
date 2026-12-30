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

  it("avisa quando uma categoria chega perto ou passa do orçamento, uma vez por nível", () => {
    const com = (percentual: number) => ({ ...situacao(null), orcamentos: [{ categoriaId: 7, nome: "Lazer", percentual }] });
    expect(alertasPendentes(com(50), ligado, [], "pt")).toEqual([]);
    const [perto] = alertasPendentes(com(85), ligado, [], "pt");
    expect(perto.texto).toBe("Lazer já usou 85% do limite do mês.");
    expect(alertasPendentes(com(90), ligado, perto.marcar, "pt")).toEqual([]);
    const [estourou] = alertasPendentes(com(120), ligado, perto.marcar, "pt");
    expect(estourou.texto).toBe("Lazer passou do limite do mês (120%).");
    expect(alertasPendentes(com(120), { ...ligado, avisarOrcamento: false }, [], "pt")).toEqual([]);
  });

  it("valida a configuração guardada", () => {
    expect(validarAlertas(null)).toEqual(ALERTAS_PADRAO);
    expect(validarAlertas({ ligado: true, avisarEm: [100, 55, 70, 70], avisarSobraNegativa: "sim" })).toEqual({ ligado: true, avisarEm: [70, 100], avisarSobraNegativa: true, avisarOrcamento: true, avisoDiario: false });
  });

  it("avisa uma vez por dia quanto dá para gastar, só se a opção estiver ligada e sobrar algo", () => {
    const dia = { ...situacao(10), hoje: "2026-12-29", livrePorDiaCentavos: 123456 };
    expect(alertasPendentes(dia, ligado, [], "pt")).toEqual([]);
    const diario = { ...ligado, avisoDiario: true };
    const [alerta] = alertasPendentes(dia, diario, [], "pt");
    expect(alerta.texto).toContain("R$ 1.234,56");
    expect(alertasPendentes(dia, diario, alerta.marcar, "pt")).toEqual([]);
    expect(alertasPendentes({ ...dia, hoje: "2026-12-30" }, diario, alerta.marcar, "pt")).toHaveLength(1);
    expect(alertasPendentes({ ...dia, livrePorDiaCentavos: 0 }, diario, [], "pt")).toEqual([]);
    expect(alertasPendentes(dia, diario, [], "en")[0].texto).toContain("R$1,234.56");
  });
});
