/**
 * Atualização do app: consulta o release mais recente no GitHub, baixa o .deb e confere o SHA256
 * contra o arquivo SHA256SUMS do mesmo release antes de entregar o pacote ao instalador do sistema.
 * Só roda quando a pessoa pede, e nenhum dado dela é enviado.
 */
import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, readdir, rm } from "node:fs/promises";
import { join } from "node:path";

const URL_DA_CONSULTA = "https://api.github.com/repos/luisfilippe650/app_financias/releases/latest";
const PREFIXO_DA_PAGINA = "https://github.com/luisfilippe650/app_financias/releases";
const PREFIXO_DOS_ARQUIVOS = `${PREFIXO_DA_PAGINA}/download/`;
const SEGUNDOS_DE_ESPERA = 8;
const SEGUNDOS_DE_ESPERA_DO_DOWNLOAD = 600;
const TAMANHO_MAXIMO = 500 * 1024 * 1024;
const NOME_DAS_SOMAS = "SHA256SUMS";

export interface PacoteDaVersao {
  nome: string;
  url: string;
}

export interface ResultadoDaVerificacao {
  versaoAtual: string;
  /** null quando ainda não há nenhuma versão publicada. */
  ultimaVersao: string | null;
  disponivel: boolean;
  /** Página da versão nova para baixar; só quando `disponivel`. */
  url: string | null;
  /** O .deb e o arquivo de somas, quando o release traz os dois (só então dá para atualizar de dentro do app). */
  pacote: PacoteDaVersao | null;
  somas: PacoteDaVersao | null;
}

const FORMATO_DA_VERSAO = /^v?(\d+)\.(\d+)\.(\d+)$/;

function numerosDaVersao(versao: string): number[] | null {
  const partes = FORMATO_DA_VERSAO.exec(versao);
  return partes ? partes.slice(1).map(Number) : null;
}

/** true se `candidata` é mais nova que `atual`. Versão fora do formato 1.2.3 nunca conta como nova. */
export function ehMaisNova(candidata: string, atual: string): boolean {
  const a = numerosDaVersao(candidata);
  const b = numerosDaVersao(atual);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}

interface RespostaHttp {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
  text(): Promise<string>;
  body: AsyncIterable<Uint8Array> | null;
}
type Buscar = (url: string, opcoes: { headers: Record<string, string>; signal: AbortSignal }) => Promise<RespostaHttp>;

const sem = { pacote: null, somas: null } as const;

/** Só aceita arquivos do release deste projeto no GitHub: o que vier na resposta não manda o app baixar de outro lugar. */
function arquivoDoRelease(assets: unknown, aceita: (nome: string) => boolean): PacoteDaVersao | null {
  if (!Array.isArray(assets)) return null;
  for (const asset of assets as Array<{ name?: unknown; browser_download_url?: unknown }>) {
    if (typeof asset.name === "string" && typeof asset.browser_download_url === "string" && aceita(asset.name) && asset.browser_download_url.startsWith(PREFIXO_DOS_ARQUIVOS)) {
      return { nome: asset.name, url: asset.browser_download_url };
    }
  }
  return null;
}

const cabecalhos = { accept: "application/vnd.github+json", "user-agent": "Prumo" };

export async function verificarAtualizacao(versaoAtual: string, buscar: Buscar = fetch as unknown as Buscar): Promise<ResultadoDaVerificacao> {
  const resposta = await buscar(URL_DA_CONSULTA, { headers: cabecalhos, signal: AbortSignal.timeout(SEGUNDOS_DE_ESPERA * 1000) });
  if (resposta.status === 404) return { versaoAtual, ultimaVersao: null, disponivel: false, url: null, ...sem };
  if (!resposta.ok) throw new Error(`O GitHub respondeu ${resposta.status}`);

  const release = (await resposta.json()) as { tag_name?: unknown; html_url?: unknown; assets?: unknown };
  const etiqueta = typeof release.tag_name === "string" ? release.tag_name : "";
  if (!numerosDaVersao(etiqueta)) throw new Error("Resposta do GitHub inesperada");

  const ultimaVersao = etiqueta.replace(/^v/, "");
  const disponivel = ehMaisNova(ultimaVersao, versaoAtual);
  if (!disponivel) return { versaoAtual, ultimaVersao, disponivel, url: null, ...sem };

  // Só aceita o link se for uma página de releases deste projeto.
  const url = typeof release.html_url === "string" && release.html_url.startsWith(PREFIXO_DA_PAGINA) ? release.html_url : PREFIXO_DA_PAGINA;
  const pacote = arquivoDoRelease(release.assets, (nome) => nome === `prumo_${ultimaVersao}_amd64.deb`);
  const somas = arquivoDoRelease(release.assets, (nome) => nome === NOME_DAS_SOMAS);
  return { versaoAtual, ultimaVersao, disponivel, url, pacote: pacote && somas ? pacote : null, somas: pacote && somas ? somas : null };
}

/** Acha, no texto do SHA256SUMS ("<soma>  <arquivo>" por linha), a soma esperada do arquivo. */
export function somaEsperada(textoDasSomas: string, nomeDoArquivo: string): string | null {
  for (const linha of textoDasSomas.split("\n")) {
    const partes = /^([0-9a-f]{64})\s+\*?(\S+)$/i.exec(linha.trim());
    if (partes && partes[2] === nomeDoArquivo) return partes[1].toLowerCase();
  }
  return null;
}

/**
 * Baixa o .deb para `pasta`, confere o SHA256 e devolve o caminho do arquivo.
 * Se a soma não bater (arquivo corrompido ou trocado), apaga o arquivo e recusa.
 */
export async function baixarPacote(pacote: PacoteDaVersao, somas: PacoteDaVersao, pasta: string, buscar: Buscar = fetch as unknown as Buscar): Promise<string> {
  const textoDasSomas = await (await pedir(somas.url, buscar, SEGUNDOS_DE_ESPERA)).text();
  const esperada = somaEsperada(textoDasSomas, pacote.nome);
  if (!esperada) throw new Error("O release não traz a soma de verificação deste pacote");

  await mkdir(pasta, { recursive: true });
  // Pacotes de atualizações anteriores não servem mais.
  for (const antigo of await readdir(pasta)) if (antigo.endsWith(".deb")) await rm(join(pasta, antigo), { force: true });

  const resposta = await pedir(pacote.url, buscar, SEGUNDOS_DE_ESPERA_DO_DOWNLOAD);
  if (!resposta.body) throw new Error("O GitHub não enviou o arquivo");

  const caminho = join(pasta, pacote.nome);
  const soma = createHash("sha256");
  const arquivo = createWriteStream(caminho);
  let tamanho = 0;
  try {
    for await (const pedaco of resposta.body) {
      tamanho += pedaco.length;
      if (tamanho > TAMANHO_MAXIMO) throw new Error("O arquivo é maior do que o esperado");
      soma.update(pedaco);
      if (!arquivo.write(pedaco)) await new Promise<void>((continuar) => arquivo.once("drain", () => continuar()));
    }
    await new Promise<void>((fim, falha) => arquivo.end((erro?: Error | null) => (erro ? falha(erro) : fim())));
    if (soma.digest("hex") !== esperada) throw new Error("O pacote baixado não confere com a soma de verificação e foi descartado");
  } catch (erro) {
    arquivo.destroy();
    await rm(caminho, { force: true });
    throw erro;
  }
  return caminho;
}

async function pedir(url: string, buscar: Buscar, segundos: number): Promise<RespostaHttp> {
  if (!url.startsWith(PREFIXO_DOS_ARQUIVOS)) throw new Error("Endereço de download não permitido");
  const resposta = await buscar(url, { headers: { "user-agent": "Prumo" }, signal: AbortSignal.timeout(segundos * 1000) });
  if (!resposta.ok) throw new Error(`O GitHub respondeu ${resposta.status}`);
  return resposta;
}
