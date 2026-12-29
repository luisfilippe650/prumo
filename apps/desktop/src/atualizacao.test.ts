import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { baixarPacote, ehMaisNova, somaEsperada, verificarAtualizacao } from "./atualizacao";

const BASE = "https://github.com/luisfilippe650/app_financias/releases";
const resposta = (status: number, corpo: unknown = {}) => async () => ({
  ok: status >= 200 && status < 300, status, json: async () => corpo, text: async () => String(corpo), body: null,
});
const arquivos = (conteudos: Record<string, string>) => async (url: string) => {
  const conteudo = conteudos[url];
  return {
    ok: conteudo !== undefined, status: conteudo !== undefined ? 200 : 404, json: async () => ({}), text: async () => conteudo ?? "",
    body: conteudo !== undefined ? (async function* () { yield new TextEncoder().encode(conteudo.slice(0, 3)); yield new TextEncoder().encode(conteudo.slice(3)); })() : null,
  };
};
const release = (extra: object = {}) => ({
  tag_name: "v0.2.0", html_url: `${BASE}/tag/v0.2.0`,
  assets: [
    { name: "prumo_0.2.0_amd64.deb", browser_download_url: `${BASE}/download/v0.2.0/prumo_0.2.0_amd64.deb` },
    { name: "SHA256SUMS", browser_download_url: `${BASE}/download/v0.2.0/SHA256SUMS` },
  ],
  ...extra,
});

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
  it("avisa quando há versão nova e traz o pacote e as somas", async () => {
    const r = await verificarAtualizacao("0.1.0", resposta(200, release()));
    expect(r).toMatchObject({ ultimaVersao: "0.2.0", disponivel: true, url: `${BASE}/tag/v0.2.0` });
    expect(r.pacote?.nome).toBe("prumo_0.2.0_amd64.deb");
    expect(r.somas?.nome).toBe("SHA256SUMS");
  });

  it("sem o arquivo de somas não oferece atualizar de dentro do app", async () => {
    const r = await verificarAtualizacao("0.1.0", resposta(200, release({ assets: [release().assets[0]] })));
    expect(r).toMatchObject({ disponivel: true, pacote: null, somas: null });
  });

  it("ignora arquivos que não sejam deste projeto no GitHub", async () => {
    const assets = [{ name: "prumo_0.2.0_amd64.deb", browser_download_url: "https://exemplo.com/prumo.deb" }, release().assets[1]];
    expect((await verificarAtualizacao("0.1.0", resposta(200, release({ assets })))).pacote).toBeNull();
  });

  it("diz que está em dia e não devolve link", async () => {
    expect(await verificarAtualizacao("0.2.0", resposta(200, release()))).toMatchObject({ disponivel: false, url: null, pacote: null });
  });

  it("sem nenhuma versão publicada (404) não é erro", async () => {
    expect(await verificarAtualizacao("0.1.0", resposta(404))).toMatchObject({ ultimaVersao: null, disponivel: false });
  });

  it("troca por a página de releases do projeto qualquer link que venha de outro lugar", async () => {
    const r = await verificarAtualizacao("0.1.0", resposta(200, release({ html_url: "https://exemplo.com/baixe-aqui" })));
    expect(r.url).toBe(BASE);
  });

  it("recusa erro do GitHub e resposta fora do formato", async () => {
    await expect(verificarAtualizacao("0.1.0", resposta(500))).rejects.toThrow("500");
    await expect(verificarAtualizacao("0.1.0", resposta(200, { tag_name: "nightly" }))).rejects.toThrow("inesperada");
  });
});

describe("baixar e conferir o pacote", () => {
  const pacote = { nome: "prumo_0.2.0_amd64.deb", url: `${BASE}/download/v0.2.0/prumo_0.2.0_amd64.deb` };
  const somas = { nome: "SHA256SUMS", url: `${BASE}/download/v0.2.0/SHA256SUMS` };
  const conteudo = "conteudo-do-pacote";
  const soma = (texto: string) => createHash("sha256").update(texto).digest("hex");
  const pasta = () => mkdtempSync(join(tmpdir(), "prumo-teste-"));

  it("lê a soma esperada do SHA256SUMS", () => {
    const hash = "a".repeat(64);
    expect(somaEsperada(`${hash}  prumo_0.2.0_amd64.deb\n${"b".repeat(64)}  outro.deb\n`, "prumo_0.2.0_amd64.deb")).toBe(hash);
    expect(somaEsperada(`${hash} *prumo_0.2.0_amd64.deb`, "prumo_0.2.0_amd64.deb")).toBe(hash);
    expect(somaEsperada("lixo", "prumo_0.2.0_amd64.deb")).toBeNull();
  });

  it("baixa o arquivo quando a soma confere", async () => {
    const destino = pasta();
    const caminho = await baixarPacote(pacote, somas, destino, arquivos({ [somas.url]: `${soma(conteudo)}  ${pacote.nome}\n`, [pacote.url]: conteudo }));
    expect(caminho).toBe(join(destino, pacote.nome));
    expect(readFileSync(caminho, "utf8")).toBe(conteudo);
  });

  it("descarta o arquivo quando a soma não confere", async () => {
    const destino = pasta();
    await expect(baixarPacote(pacote, somas, destino, arquivos({ [somas.url]: `${soma("outro")}  ${pacote.nome}\n`, [pacote.url]: conteudo }))).rejects.toThrow("não confere");
    expect(existsSync(join(destino, pacote.nome))).toBe(false);
  });

  it("recusa quando o release não traz a soma do pacote", async () => {
    await expect(baixarPacote(pacote, somas, pasta(), arquivos({ [somas.url]: `${soma("x")}  outro.deb\n`, [pacote.url]: conteudo }))).rejects.toThrow("soma de verificação");
  });

  it("recusa endereço fora do release do projeto e apaga pacotes antigos", async () => {
    await expect(baixarPacote({ nome: "x.deb", url: "https://exemplo.com/x.deb" }, somas, pasta(), arquivos({}))).rejects.toThrow();
    const destino = pasta();
    writeFileSync(join(destino, "prumo_0.0.1_amd64.deb"), "velho");
    await baixarPacote(pacote, somas, destino, arquivos({ [somas.url]: `${soma(conteudo)}  ${pacote.nome}\n`, [pacote.url]: conteudo }));
    expect(existsSync(join(destino, "prumo_0.0.1_amd64.deb"))).toBe(false);
  });
});
