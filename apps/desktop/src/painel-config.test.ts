import { describe, expect, it } from "vitest";
import { CONFIGURACAO_DO_PAINEL_PADRAO, validarConfiguracao } from "./painel-config";

describe("validarConfiguracao", () => {
  it("sem nada, devolve o padrão", () => {
    expect(validarConfiguracao(undefined)).toEqual(CONFIGURACAO_DO_PAINEL_PADRAO);
    expect(validarConfiguracao("lixo")).toEqual(CONFIGURACAO_DO_PAINEL_PADRAO);
  });

  it("aceita os valores conhecidos e muda só o que veio", () => {
    expect(validarConfiguracao({ exibicao: "barra", monocromatico: true })).toEqual({ ...CONFIGURACAO_DO_PAINEL_PADRAO, exibicao: "barra", monocromatico: true });
  });

  it("descarta valores desconhecidos e campos de fora", () => {
    expect(validarConfiguracao({ exibicao: "piscando", valor: 3, idioma: "fr", extra: "x", adicaoRapida: "sim" })).toEqual(CONFIGURACAO_DO_PAINEL_PADRAO);
  });

  it("parte da configuração atual quando ela é informada", () => {
    const atual = { ...CONFIGURACAO_DO_PAINEL_PADRAO, exibicao: "ambos" as const };
    expect(validarConfiguracao({ idioma: "en" }, atual)).toEqual({ ...atual, idioma: "en" });
  });
});
