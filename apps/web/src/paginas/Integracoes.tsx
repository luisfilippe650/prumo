import { useState } from "react";
import { usarDados } from "../api/usar-dados";
import { Aviso, Campo, Carregamento, Titulo } from "../componentes/basicos";
import { t } from "../i18n";

type Ponte = NonNullable<Window["financasApp"]>["integracoes"];

export function Integracoes() {
  const ponte = window.financasApp?.integracoes;
  if (!ponte) {
    return (
      <>
        <Titulo>{t("Ubuntu")}</Titulo>
        <Aviso tipo="atencao">{t("Estas opções só existem no aplicativo instalado.")}</Aviso>
      </>
    );
  }
  return <Painel ponte={ponte} />;
}

const ESTILOS: Array<[ConfiguracaoDoPainel["estilo"], string]> = [
  ["texto", "Só o valor"],
  ["logo", "Só o logo do Prumo"],
  ["logo_e_texto", "Logo e valor"],
  ["barra", "Barra do quanto da renda já foi gasto"],
];

const VALORES: Array<[ConfiguracaoDoPainel["mostrar"], string]> = [
  ["sobra", "Sobra do mês"],
  ["acumulado", "Acumulado"],
  ["faturas", "Faturas do mês"],
  ["gasto_do_salario", "% da renda já gasta"],
];

/** O que aparece na barra superior do GNOME. A extensão lê estas escolhas na hora, sem reiniciar. */
function AparenciaDoPainel({ ponte }: { ponte: Ponte }) {
  const { dados: configuracao, carregando, erro, recarregar } = usarDados(() => ponte.configuracaoDoPainel());
  const [problema, setProblema] = useState<string>();

  async function mudar(mudancas: Partial<ConfiguracaoDoPainel>) {
    try {
      setProblema(undefined);
      await ponte.atualizarPainel(mudancas);
      await recarregar();
    } catch (e) {
      setProblema((e as Error).message);
    }
  }

  return (
    <>
      <h2>{t("Aparência no painel")}</h2>
      {problema && <Aviso>{problema}</Aviso>}
      <Carregamento carregando={carregando} erro={erro}>
        {configuracao && (
          <div className="formulario">
            <Campo rotulo={t("Como aparece")}>
              <select value={configuracao.estilo} onChange={(e) => void mudar({ estilo: e.target.value as ConfiguracaoDoPainel["estilo"] })}>
                {ESTILOS.map(([valor, rotulo]) => <option key={valor} value={valor}>{t(rotulo)}</option>)}
              </select>
            </Campo>
            <Campo rotulo={t("O que mostrar")}>
              <select value={configuracao.mostrar} onChange={(e) => void mudar({ mostrar: e.target.value as ConfiguracaoDoPainel["mostrar"] })}>
                {VALORES.map(([valor, rotulo]) => <option key={valor} value={valor}>{t(rotulo)}</option>)}
              </select>
            </Campo>
            <label className="caixa-de-marcar">
              <input type="checkbox" checked={configuracao.monocromatico} onChange={(e) => void mudar({ monocromatico: e.target.checked })} />
              {t("Preto e branco (sem cores no painel)")}
            </label>
            <label className="caixa-de-marcar">
              <input type="checkbox" checked={configuracao.adicaoRapida} onChange={(e) => void mudar({ adicaoRapida: e.target.checked })} />
              {t("Atalho “Adicionar gasto” no menu do painel")}
            </label>
          </div>
        )}
      </Carregamento>
    </>
  );
}

function Painel({ ponte }: { ponte: Ponte }) {
  const { dados: estado, carregando, erro, recarregar } = usarDados(() => ponte.estado());
  const [ocupado, setOcupado] = useState(false);
  const [mensagem, setMensagem] = useState<{ texto: string; erro: boolean }>();

  async function executar(acao: () => Promise<string>) {
    setOcupado(true);
    try {
      setMensagem({ texto: await acao(), erro: false });
    } catch (e) {
      setMensagem({ texto: (e as Error).message, erro: true });
    } finally {
      setOcupado(false);
      await recarregar();
    }
  }

  return (
    <>
      <Titulo>{t("Ubuntu")}</Titulo>
      <p className="ajuda">{t("Opcional. Nada aqui é ligado sem você pedir, e dá para desfazer.")}</p>
      {mensagem && <Aviso tipo={mensagem.erro ? "erro" : "atencao"}>{mensagem.texto}</Aviso>}
      <Carregamento carregando={carregando} erro={erro}>
        {estado && (
          <>
            <h2>{t("Backup e painel automáticos")}</h2>
            <section className="cartao">
              <header>
                <div>
                  <strong>{t("Manutenção diária")}</strong>
                  <small>{t("Um timer do systemd atualiza os dados do painel todo dia e copia o banco toda semana. Guarda as 8 últimas cópias em")}: <code>~/.local/share/financas/backups</code></small>
                  <small>{t("Copie essa pasta de vez em quando para um pendrive ou para a nuvem: um backup no mesmo computador não protege de um disco com defeito.")}</small>
                </div>
                <span className={`chip situacao ${estado.timerAtivo ? "pago" : ""}`}>{estado.timerAtivo ? t("Ligado") : t("Desligado")}</span>
                {estado.timerAtivo ? (
                  <button className="secundario" disabled={ocupado} onClick={() => executar(() => ponte.desativarTimer())}>{t("Desligar")}</button>
                ) : (
                  <button className="primario" disabled={ocupado || !estado.systemdDisponivel} onClick={() => executar(() => ponte.ativarTimer())}>{t("Ligar")}</button>
                )}
              </header>
              {!estado.systemdDisponivel && <p className="ajuda" style={{ padding: "0 18px 14px" }}>{t("O systemd de usuário não está disponível neste computador.")}</p>}
            </section>

            <h2>{t("Painel do GNOME")}</h2>
            <section className="cartao">
              <header>
                <div>
                  <strong>{t("Sobra do mês na barra superior")}</strong>
                  <small>{t("Mostra quanto sobra e a fatura de cada cartão. Só lê o resumo gerado pelo app: não altera nada.")}</small>
                  <small>{t("Depois de instalar, pode ser preciso sair da sessão e entrar de novo.")}</small>
                </div>
                <span className={`chip situacao ${estado.extensaoAtiva ? "pago" : ""}`}>
                  {estado.extensaoAtiva ? t("Ativa") : estado.extensaoInstalada ? t("Instalada") : t("Não instalada")}
                </span>
                {estado.extensaoInstalada ? (
                  <button className="secundario" disabled={ocupado} onClick={() => executar(() => ponte.removerExtensao())}>{t("Remover")}</button>
                ) : (
                  <button className="primario" disabled={ocupado || !estado.gnomeDisponivel} onClick={() => executar(() => ponte.instalarExtensao())}>{t("Instalar")}</button>
                )}
              </header>
              {!estado.gnomeDisponivel && <p className="ajuda" style={{ padding: "0 18px 14px" }}>{t("O GNOME Shell não foi encontrado neste computador.")}</p>}
            </section>
            <AparenciaDoPainel ponte={ponte} />
            {estado.timerAtivo === false && estado.extensaoInstalada && (
              <Aviso tipo="atencao">{t("A extensão lê dados que o app atualiza ao fechar. Ligue a manutenção diária para mantê-los em dia.")}</Aviso>
            )}
          </>
        )}
      </Carregamento>
    </>
  );
}
