import { useEffect, useState } from "react";
import { api } from "../api/cliente";
import { Aviso, Titulo } from "../componentes/basicos";
import { t } from "../i18n";

const CHAVE_GRAVAR_SEM_CONFIRMAR = "claude.gravar_sem_confirmar";
const ARQUIVO_DE_CONFIGURACAO = "~/.config/Claude/claude_desktop_config.json";

export function Claude() {
  const configuracao = window.financasApp?.configuracaoDoClaude;
  const [copiado, setCopiado] = useState(false);
  const texto = JSON.stringify(configuracao, null, 2);

  const [semConfirmar, setSemConfirmar] = useState(false);
  useEffect(() => {
    void api
      .obterPreferencia<{ ligado: boolean }>(CHAVE_GRAVAR_SEM_CONFIRMAR)
      .then((guardado) => setSemConfirmar(guardado?.ligado === true))
      .catch(() => undefined);
  }, []);

  async function alternarSemConfirmar(ligado: boolean) {
    setSemConfirmar(ligado);
    await api.salvarPreferencia(CHAVE_GRAVAR_SEM_CONFIRMAR, { ligado }).catch(() => setSemConfirmar(!ligado));
  }

  async function copiar() {
    await navigator.clipboard.writeText(texto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  }

  return (
    <>
      <Titulo>{t("Claude")}</Titulo>
      <p className="ajuda">
        {t("Opcional. Conecte o Claude Desktop para perguntar “quanto sobra em março?” ou cadastrar uma compra conversando.")}{" "}
        {t("Por padrão, o Claude mostra o que vai gravar e espera o seu sim. Ele pode cadastrar e atualizar, mas não consegue apagar nada.")}
      </p>
      {!configuracao ? (
        <Aviso tipo="atencao">{t("Esta configuração só está disponível no aplicativo instalado.")}</Aviso>
      ) : (
        <>
          <ol className="passos">
            <li>{t("Abra o Claude Desktop e vá em Configurações, Desenvolvedor, Editar configuração.")}</li>
            <li>{t("No arquivo {arquivo}, cole o trecho abaixo dentro das chaves principais. Se já houver mcpServers, acrescente só a entrada financas.", { arquivo: ARQUIVO_DE_CONFIGURACAO })}</li>
            <li>{t("Feche o Claude Desktop por completo e abra de novo.")}</li>
          </ol>
          <div className="grupo codigo">
            <pre>{texto}</pre>
          </div>
          <button className="primario" onClick={copiar}>{copiado ? t("Copiado") : t("Copiar configuração")}</button>
          <h2>{t("Gravação")}</h2>
          <label className="opcao">
            <input type="checkbox" checked={semConfirmar} onChange={(e) => void alternarSemConfirmar(e.target.checked)} />
            <span>
              {t("Deixar o Claude gravar sem pedir confirmação")}
              <small>{t("Para cadastro rápido: compras, pagamentos e metas entram na hora. Ele continua sem poder apagar, e você desfaz pelo app.")}</small>
            </span>
          </label>
          <p className="ajuda">{t("As conversas com o Claude passam pelo serviço dele, fora do seu computador. Não coloque número de cartão, senha ou CPF no app.")}</p>
        </>
      )}
    </>
  );
}
