import { useEffect, useState } from "react";
import { api } from "../api/cliente";
import { Aviso, Titulo } from "../componentes/basicos";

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
      <Titulo>Claude</Titulo>
      <p className="ajuda">
        Opcional. Conecte o Claude Desktop para perguntar “quanto sobra em março?” ou cadastrar uma compra conversando.
        Por padrão, o Claude mostra o que vai gravar e espera o seu sim. Ele pode cadastrar e atualizar, mas não consegue apagar nada.
      </p>
      {!configuracao ? (
        <Aviso tipo="atencao">Esta configuração só está disponível no aplicativo instalado.</Aviso>
      ) : (
        <>
          <ol className="passos">
            <li>Abra o Claude Desktop e vá em Configurações, Desenvolvedor, Editar configuração.</li>
            <li>No arquivo <code>{ARQUIVO_DE_CONFIGURACAO}</code>, cole o trecho abaixo dentro das chaves principais (se já houver <code>mcpServers</code>, acrescente só a entrada <code>financas</code>).</li>
            <li>Feche o Claude Desktop por completo e abra de novo.</li>
          </ol>
          <div className="grupo codigo">
            <pre>{texto}</pre>
          </div>
          <button className="primario" onClick={copiar}>{copiado ? "Copiado" : "Copiar configuração"}</button>
          <h2>Gravação</h2>
          <label className="opcao">
            <input type="checkbox" checked={semConfirmar} onChange={(e) => void alternarSemConfirmar(e.target.checked)} />
            <span>
              Deixar o Claude gravar sem pedir confirmação
              <small>Para cadastro rápido: compras, pagamentos e metas entram na hora. Ele continua sem poder apagar, e você desfaz pelo app.</small>
            </span>
          </label>
          <p className="ajuda">As respostas do Claude passam pela Anthropic. Não coloque número de cartão, senha ou CPF no app.</p>
        </>
      )}
    </>
  );
}
