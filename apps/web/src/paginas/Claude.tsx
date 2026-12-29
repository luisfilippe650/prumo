import { useState } from "react";
import { Aviso, Titulo } from "../componentes/basicos";

const ARQUIVO_DE_CONFIGURACAO = "~/.config/Claude/claude_desktop_config.json";

export function Claude() {
  const configuracao = window.financasApp?.configuracaoDoClaude;
  const [copiado, setCopiado] = useState(false);
  const texto = JSON.stringify(configuracao, null, 2);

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
        O Claude sempre mostra o que vai gravar e espera o seu sim, e não consegue apagar nada.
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
          <p className="ajuda">As respostas do Claude passam pela Anthropic. Não coloque número de cartão, senha ou CPF no app.</p>
        </>
      )}
    </>
  );
}
