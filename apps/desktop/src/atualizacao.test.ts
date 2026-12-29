import { describe, expect, it } from "vitest";
import { ehMaisNova, verificarAtualizacao } from "./atualizacao";

const resposta = (status: number, corpo: unknown = {}) => async () => ({ ok: status >= 200 && status < 300, status, json: async () => corpo });

describe("comparar versões", () => {
  it("compara número a número, não texto", () => {
    expect(ehMaisNova("0.2.0", "0.1.0")).toBe(true);
    expect(ehMaisNova("0.10.0", "0.9.0")).toBe(true);
    expect(ehMaisNova("1.0.0", "0.99.99")).toBe(true);
    expect(ehMaisNova("0.1.0", "0.1.0")).toBe(false);
    expect(ehMaisNova("0.0.9", "0.1.0")).toBe(false);
  });

  it("versão fora do formato nunca conta como nova", () => {
    expect(ehMaisNova("abc", "0.1.0")).toBe(false);
    expect(ehMaisNova("1.0.0-beta", "0.1.0")).toBe(false);
  });
});

describe("verificar atualização", () => {
  it("avisa quando há versão nova e dá o link dela", async () => {
    const r = await verificarAtualizacao("0.1.0", resposta(200, { tag_name: "v0.2.0", html_url: "https://github.com/luisfilippe650/app_financias/releases/tag/v0.2.0" }));
    expect(r).toEqual({ versaoAtual: "0.1.0", ultimaVersao: "0.2.0", disponivel: true, url: "https://github.com/luisfilippe650/app_financias/releases/tag/v0.2.0" });
  });

  it("diz que está em dia e não devolve link", async () => {
    const r = await verificarAtualizacao("0.2.0", resposta(200, { tag_name: "v0.2.0", html_url: "https://github.com/luisfilippe650/app_financias/releases/tag/v0.2.0" }));
    expect(r).toMatchObject({ disponivel: false, url: null, ultimaVersao: "0.2.0" });
  });

  it("sem nenhuma versão publicada (404) não é erro", async () => {
    expect(await verificarAtualizacao("0.1.0", resposta(404))).toEqual({ versaoAtual: "0.1.0", ultimaVersao: null, disponivel: false, url: null });
  });

  it("troca por a página de releases do projeto qualquer link que venha de outro lugar", async () => {
    const r = await verificarAtualizacao("0.1.0", resposta(200, { tag_name: "v0.2.0", html_url: "https://exemplo.com/baixe-aqui" }));
    expect(r.url).toBe("https://github.com/luisfilippe650/app_financias/releases");
  });

  it("recusa erro do GitHub e resposta fora do formato", async () => {
    await expect(verificarAtualizacao("0.1.0", resposta(500))).rejects.toThrow("500");
    await expect(verificarAtualizacao("0.1.0", resposta(200, { tag_name: "nightly" }))).rejects.toThrow("inesperada");
  });
});
