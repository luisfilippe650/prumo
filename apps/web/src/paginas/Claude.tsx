import { useEffect, useState } from "react";
import { api } from "../api/cliente";
import { Aviso, Titulo } from "../componentes/basicos";
import { t } from "../i18n";

const CHAVE_GRAVAR_SEM_CONFIRMAR = "claude.gravar_sem_confirmar";
const ARQUIVO_DE_CONFIGURACAO = "~/.config/Claude/claude_desktop_config.json";

const PEDIDOS = [
  "Analise a minha saúde financeira deste mês e monte um plano de 3 passos para melhorar.",
  "O que mais pesou no meu mês em relação aos meses anteriores? Aponte os principais culpados.",
  "O que eu posso cortar para o mês fechar no positivo? Use a simulação para mostrar o efeito.",
  "Crie uma meta para uma reserva de emergência com prazo realista para a minha sobra.",
];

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
          <h2>{t("Pedidos prontos")}</h2>
          <p className="ajuda">{t("Cole no Claude para ele analisar seus números e propor um plano. Ele só consulta, e nada é gravado sem o seu sim.")}</p>
          <ul className="lista">
            {PEDIDOS.map((pedido) => (
              <li key={pedido}>
                <span>{t(pedido)}</span>
                <button className="secundario" onClick={() => void navigator.clipboard.writeText(t(pedido))}>{t("Copiar")}</button>
              </li>
            ))}
          </ul>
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
