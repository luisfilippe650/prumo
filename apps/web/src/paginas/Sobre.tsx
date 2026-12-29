import { useState } from "react";
import logo from "../assets/prumo.svg";
import { Titulo } from "../componentes/basicos";
import { t, usarIdioma, type Idioma } from "../i18n";
import { SOBRE } from "../sobre";
import { trocarTema, usarTema, type Tema } from "../tema";

function Link({ href, children }: { href: string; children: string }) {
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}

type Atualizacao = Awaited<ReturnType<NonNullable<Window["financasApp"]>["verificarAtualizacao"]>>;
type Etapa = "ocioso" | "verificando" | "baixando" | "instalador-aberto";

/** Pergunta ao GitHub se há versão nova e, se a pessoa quiser, baixa e abre o instalador. Nada acontece sozinho. */
function VerificarAtualizacao() {
  const app = window.financasApp;
  const [etapa, setEtapa] = useState<Etapa>("ocioso");
  const [resultado, setResultado] = useState<Atualizacao>();
  const [erro, setErro] = useState<string>();
  if (!app) return null;

  async function verificar() {
    setEtapa("verificando");
    setErro(undefined);
    try {
      setResultado(await app!.verificarAtualizacao());
    } catch {
      setResultado(undefined);
      setErro(t("Não foi possível consultar o GitHub. Verifique a conexão e tente de novo."));
    } finally {
      setEtapa("ocioso");
    }
  }

  async function atualizar() {
    setEtapa("baixando");
    setErro(undefined);
    try {
      await app!.atualizar();
      setEtapa("instalador-aberto");
    } catch (e) {
      setErro((e as Error).message);
      setEtapa("ocioso");
    }
  }

  const ocupado = etapa === "verificando" || etapa === "baixando";
  const podeAtualizar = resultado?.disponivel && resultado.pacote !== null && etapa !== "instalador-aberto";

  return (
    <li>
      <span>
        {t("Atualizações")}
        <small>
          {erro}
          {!erro && etapa === "instalador-aberto" && t("Pacote conferido. Confirme a instalação no instalador do sistema e abra o Prumo de novo.")}
          {!erro && etapa !== "instalador-aberto" && resultado?.disponivel && <>{t("Versão {versao} disponível.", { versao: resultado.ultimaVersao ?? "" })} <Link href={resultado.url ?? ""}>{t("Ver no GitHub")}</Link></>}
          {!erro && etapa !== "instalador-aberto" && resultado && !resultado.disponivel && (resultado.ultimaVersao ? t("Você está na versão mais recente ({versao}).", { versao: resultado.versaoAtual }) : t("Ainda não há versão publicada."))}
          {!erro && !resultado && t("Consulta o GitHub só quando você clica. Nenhum dado seu é enviado.")}
        </small>
      </span>
      {podeAtualizar ? (
        <button className="primario" disabled={ocupado} onClick={() => void atualizar()}>{etapa === "baixando" ? t("Baixando…") : t("Baixar e instalar")}</button>
      ) : (
        <button className="secundario" disabled={ocupado} onClick={() => void verificar()}>{etapa === "verificando" ? t("Verificando…") : t("Verificar agora")}</button>
      )}
    </li>
  );
}

export function Sobre() {
  const { idioma, trocar } = usarIdioma();
  const tema = usarTema();

  function trocarIdioma(novo: Idioma) {
    trocar(novo);
    // O painel do GNOME fala o mesmo idioma do app.
    void window.financasApp?.integracoes.atualizarPainel({ idioma: novo }).catch(() => undefined);
  }
  return (
    <>
      <Titulo>{t("Sobre")}</Titulo>
      <div className="sobre-marca">
        <img src={logo} alt="" width={96} height={96} />
        <div>
          <strong>{SOBRE.nome}</strong>
          <span>{t(SOBRE.lema)}</span>
          <small>{t("Versão {versao}", { versao: __VERSAO_DO_APP__ })}</small>
        </div>
      </div>

      <h2>{t("Configurações")}</h2>
      <ul className="lista">
        <li>
          <span>{t("Idioma")}</span>
          <select value={idioma} onChange={(e) => trocarIdioma(e.target.value as Idioma)} aria-label={t("Idioma")}>
            <option value="pt">Português</option>
            <option value="en">English</option>
          </select>
        </li>
        <li>
          <span>{t("Tema")}</span>
          <select value={tema} onChange={(e) => trocarTema(e.target.value as Tema)} aria-label={t("Tema")}>
            <option value="sistema">{t("Seguir o sistema")}</option>
            <option value="claro">{t("Claro")}</option>
            <option value="escuro">{t("Escuro")}</option>
          </select>
        </li>
        <VerificarAtualizacao />
      </ul>

      <h2>{t("Para que serve")}</h2>
      <p className="ajuda">
        {t("O Prumo mostra quanto sobra em cada mês, quando cada parcela termina e quem ainda precisa te pagar.")}{" "}
        {t("Tudo fica neste computador: não há conta, login nem envio de dados pela internet.")}{" "}
        {t("O nome vem do fio de prumo, que aponta sempre para o chão: aqui, a direção certa para o seu dinheiro.")}
      </p>

      <h2>{t("Seus dados")}</h2>
      <ul className="lista">
        <li><span>{t("Banco de dados")} <small>~/.local/share/financas/financas.db</small></span></li>
        <li><span>{t("Backups semanais")} <small>~/.local/share/financas/backups</small></span></li>
      </ul>

      <h2>{t("Autor")}</h2>
      <ul className="lista">
        <li><span>{SOBRE.autor}</span></li>
        <li><span>GitHub <Link href={SOBRE.github}>github.com/luisfilippe650</Link></span></li>
        {SOBRE.linkedin && <li><span>LinkedIn <Link href={SOBRE.linkedin}>{t("Perfil no LinkedIn")}</Link></span></li>}
        <li><span>{t("Código-fonte")} <Link href={SOBRE.repositorio}>github.com/luisfilippe650/app_financias</Link></span></li>
        <li><span>{t("Licença")} <small>{t("{licenca}, código aberto", { licenca: SOBRE.licenca })}</small></span></li>
      </ul>
    </>
  );
}
