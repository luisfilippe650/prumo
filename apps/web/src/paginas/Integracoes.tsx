import { useEffect, useState } from "react";
import { api } from "../api/cliente";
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

const EXIBICOES: Array<[ConfiguracaoDoPainel["exibicao"], string]> = [
  ["texto", "Só o texto"],
  ["barra", "Só a barra de renda gasta"],
  ["ambos", "Texto e barra"],
];

const VALORES: Array<[ConfiguracaoDoPainel["valor"], string]> = [
  ["sobra", "Sobra do mês"],
  ["acumulado", "Acumulado"],
  ["faturas", "Faturas do mês"],
  ["gasto_do_salario", "% da renda"],
  ["livre_por_dia", "Quanto posso gastar por dia"],
];

const PERCENTUAIS: Array<[ConfiguracaoDoPainel["percentual"], string]> = [
  ["gasto", "Quanto já foi gasto"],
  ["restante", "Quanto ainda está livre"],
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
            <div className="estilos-prontos">
              <span>{t("Estilos prontos")}</span>
              <button className="secundario" onClick={() => void mudar({ exibicao: "ambos", valor: "gasto_do_salario", percentual: "gasto", mostrarIcone: true })}>{t("Logo, barra e %")}</button>
              <button className="secundario" onClick={() => void mudar({ exibicao: "texto", valor: "sobra", mostrarIcone: false })}>{t("Só o valor")}</button>
            </div>
            <Campo rotulo={t("Como aparece")}>
              <select value={configuracao.exibicao} onChange={(e) => void mudar({ exibicao: e.target.value as ConfiguracaoDoPainel["exibicao"] })}>
                {EXIBICOES.map(([valor, rotulo]) => <option key={valor} value={valor}>{t(rotulo)}</option>)}
              </select>
            </Campo>
            <Campo rotulo={t("O que mostrar")}>
              <select value={configuracao.valor} onChange={(e) => void mudar({ valor: e.target.value as ConfiguracaoDoPainel["valor"] })}>
                {VALORES.map(([valor, rotulo]) => <option key={valor} value={valor}>{t(rotulo)}</option>)}
              </select>
            </Campo>
            <Campo rotulo={t("Percentual da renda")}>
              <select value={configuracao.percentual} onChange={(e) => void mudar({ percentual: e.target.value as ConfiguracaoDoPainel["percentual"] })}>
                {PERCENTUAIS.map(([valor, rotulo]) => <option key={valor} value={valor}>{t(rotulo)}</option>)}
              </select>
            </Campo>
            <label className="caixa-de-marcar">
              <input type="checkbox" checked={configuracao.mostrarIcone} onChange={(e) => void mudar({ mostrarIcone: e.target.checked })} />
              {t("Mostrar o logo do Prumo no painel")}
            </label>
            <label className="caixa-de-marcar">
              <input type="checkbox" checked={configuracao.monocromatico} onChange={(e) => void mudar({ monocromatico: e.target.checked })} />
              {t("Preto e branco (sem cores no painel)")}
            </label>
            <label className="caixa-de-marcar">
              <input type="checkbox" checked={configuracao.corNoTexto} onChange={(e) => void mudar({ corNoTexto: e.target.checked })} />
              {t("Texto colorido: verde, laranja ou vermelho conforme a renda gasta")}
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
            <AlertasDeGasto />
            {estado.timerAtivo === false && estado.extensaoInstalada && (
              <Aviso tipo="atencao">{t("A extensão lê dados que o app atualiza ao fechar. Ligue a manutenção diária para mantê-los em dia.")}</Aviso>
            )}
          </>
        )}
      </Carregamento>
    </>
  );
}

interface ConfiguracaoDeAlertas {
  ligado: boolean;
  avisarEm: number[];
  avisarSobraNegativa: boolean;
  avisarOrcamento: boolean;
  avisoDiario: boolean;
}

const CHAVE_DOS_ALERTAS = "alertas";
const LIMITES = [70, 80, 90, 100];
const ALERTAS_PADRAO: ConfiguracaoDeAlertas = { ligado: false, avisarEm: [80, 100], avisarSobraNegativa: true, avisarOrcamento: true, avisoDiario: false };

/** Avisos do sistema quando os gastos passam de uma parte da renda. Desligados por padrão. */
function AlertasDeGasto() {
  const [configuracao, setConfiguracao] = useState<ConfiguracaoDeAlertas>(ALERTAS_PADRAO);
  const [problema, setProblema] = useState<string>();

  useEffect(() => {
    void api
      .obterPreferencia<Partial<ConfiguracaoDeAlertas>>(CHAVE_DOS_ALERTAS)
      .then((guardado) => guardado && setConfiguracao({ ...ALERTAS_PADRAO, ...guardado }))
      .catch((e: Error) => setProblema(e.message));
  }, []);

  async function mudar(mudancas: Partial<ConfiguracaoDeAlertas>) {
    const nova = { ...configuracao, ...mudancas };
    setConfiguracao(nova);
    try {
      setProblema(undefined);
      await api.salvarPreferencia(CHAVE_DOS_ALERTAS, nova);
      await window.financasApp?.verificarAlertas();
    } catch (e) {
      setProblema((e as Error).message);
    }
  }

  const alternarLimite = (limite: number) =>
    mudar({ avisarEm: configuracao.avisarEm.includes(limite) ? configuracao.avisarEm.filter((l) => l !== limite) : [...configuracao.avisarEm, limite].sort((a, b) => a - b) });

  return (
    <>
      <h2>{t("Alertas de gasto")}</h2>
      {problema && <Aviso>{problema}</Aviso>}
      <div className="formulario">
        <label className="caixa-de-marcar">
          <input type="checkbox" checked={configuracao.ligado} onChange={(e) => void mudar({ ligado: e.target.checked })} />
          {t("Avisar quando os gastos passarem de uma parte da renda")}
        </label>
        {configuracao.ligado && (
          <>
            <Campo rotulo={t("Avisar ao chegar em")}>
              <div className="opcoes-em-linha">
                {LIMITES.map((limite) => (
                  <label key={limite} className="caixa-de-marcar">
                    <input type="checkbox" checked={configuracao.avisarEm.includes(limite)} onChange={() => void alternarLimite(limite)} />
                    {limite}%
                  </label>
                ))}
              </div>
            </Campo>
            <label className="caixa-de-marcar">
              <input type="checkbox" checked={configuracao.avisarSobraNegativa} onChange={(e) => void mudar({ avisarSobraNegativa: e.target.checked })} />
              {t("Avisar quando o mês ficar no vermelho")}
            </label>
            <label className="caixa-de-marcar">
              <input type="checkbox" checked={configuracao.avisarOrcamento} onChange={(e) => void mudar({ avisarOrcamento: e.target.checked })} />
              {t("Avisar quando uma categoria chegar perto do limite do orçamento")}
            </label>
            <label className="caixa-de-marcar">
              <input type="checkbox" checked={configuracao.avisoDiario} onChange={(e) => void mudar({ avisoDiario: e.target.checked })} />
              {t("Aviso diário de quanto dá para gastar no dia")}
            </label>
          </>
        )}
        <p className="ajuda">{t("Os avisos aparecem só com o computador desbloqueado, uma vez por mês para cada limite, e só enquanto o Prumo estiver aberto. Se o computador estiver bloqueado, o aviso espera.")}</p>
      </div>
    </>
  );
}
