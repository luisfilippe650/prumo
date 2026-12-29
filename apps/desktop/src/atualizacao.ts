/** Verificação de versão nova. Só roda quando a pessoa pede, e só pergunta ao GitHub qual é a versão mais recente. */

const URL_DA_CONSULTA = "https://api.github.com/repos/luisfilippe650/app_financias/releases/latest";
const PREFIXO_DA_PAGINA = "https://github.com/luisfilippe650/app_financias/releases";
const SEGUNDOS_DE_ESPERA = 8;

export interface ResultadoDaVerificacao {
  versaoAtual: string;
  /** null quando ainda não há nenhuma versão publicada. */
  ultimaVersao: string | null;
  disponivel: boolean;
  /** Página da versão nova para baixar; só quando `disponivel`. */
  url: string | null;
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

type Buscar = (url: string, opcoes: { headers: Record<string, string>; signal: AbortSignal }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

export async function verificarAtualizacao(versaoAtual: string, buscar: Buscar = fetch): Promise<ResultadoDaVerificacao> {
  const resposta = await buscar(URL_DA_CONSULTA, {
    headers: { accept: "application/vnd.github+json", "user-agent": "Prumo" },
    signal: AbortSignal.timeout(SEGUNDOS_DE_ESPERA * 1000),
  });
  if (resposta.status === 404) return { versaoAtual, ultimaVersao: null, disponivel: false, url: null };
  if (!resposta.ok) throw new Error(`O GitHub respondeu ${resposta.status}`);

  const release = (await resposta.json()) as { tag_name?: unknown; html_url?: unknown };
  const etiqueta = typeof release.tag_name === "string" ? release.tag_name : "";
  if (!numerosDaVersao(etiqueta)) throw new Error("Resposta do GitHub inesperada");

  const ultimaVersao = etiqueta.replace(/^v/, "");
  const disponivel = ehMaisNova(ultimaVersao, versaoAtual);
  // Só aceita o link se for uma página de releases deste projeto: o que vier do GitHub não manda o app abrir qualquer endereço.
  const url = typeof release.html_url === "string" && release.html_url.startsWith(PREFIXO_DA_PAGINA) ? release.html_url : PREFIXO_DA_PAGINA;
  return { versaoAtual, ultimaVersao, disponivel, url: disponivel ? url : null };
}
