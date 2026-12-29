import { useState } from "react";
import { usarDados } from "../api/usar-dados";
import { Aviso, Carregamento, Titulo } from "../componentes/basicos";

type Ponte = NonNullable<Window["financasApp"]>["integracoes"];

export function Integracoes() {
  const ponte = window.financasApp?.integracoes;
  if (!ponte) {
    return (
      <>
        <Titulo>Ubuntu</Titulo>
        <Aviso tipo="atencao">Estas opções só existem no aplicativo instalado.</Aviso>
      </>
    );
  }
  return <Painel ponte={ponte} />;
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
      <Titulo>Ubuntu</Titulo>
      <p className="ajuda">Opcional. Nada aqui é ligado sem você pedir, e dá para desfazer.</p>
      {mensagem && <Aviso tipo={mensagem.erro ? "erro" : "atencao"}>{mensagem.texto}</Aviso>}
      <Carregamento carregando={carregando} erro={erro}>
        {estado && (
          <>
            <h2>Backup e painel automáticos</h2>
            <section className="cartao">
              <header>
                <div>
                  <strong>Manutenção diária</strong>
                  <small>Um timer do systemd atualiza os dados do painel todo dia e copia o banco toda semana (guarda as 8 últimas cópias em <code>~/.local/share/financas/backups</code>).</small>
                  <small>Copie essa pasta de vez em quando para um pendrive ou para a nuvem: um backup no mesmo computador não protege de um disco com defeito.</small>
                </div>
                <span className={`chip situacao ${estado.timerAtivo ? "pago" : ""}`}>{estado.timerAtivo ? "Ligado" : "Desligado"}</span>
                {estado.timerAtivo ? (
                  <button className="secundario" disabled={ocupado} onClick={() => executar(() => ponte.desativarTimer())}>Desligar</button>
                ) : (
                  <button className="primario" disabled={ocupado || !estado.systemdDisponivel} onClick={() => executar(() => ponte.ativarTimer())}>Ligar</button>
                )}
              </header>
              {!estado.systemdDisponivel && <p className="ajuda" style={{ padding: "0 18px 14px" }}>O systemd de usuário não está disponível neste computador.</p>}
            </section>

            <h2>Painel do GNOME</h2>
            <section className="cartao">
              <header>
                <div>
                  <strong>Sobra do mês na barra superior</strong>
                  <small>Mostra quanto sobra e a fatura de cada cartão. Só lê o resumo gerado pelo app: não altera nada.</small>
                  <small>Depois de instalar, pode ser preciso sair da sessão e entrar de novo.</small>
                </div>
                <span className={`chip situacao ${estado.extensaoAtiva ? "pago" : ""}`}>
                  {estado.extensaoAtiva ? "Ativa" : estado.extensaoInstalada ? "Instalada" : "Não instalada"}
                </span>
                {estado.extensaoInstalada ? (
                  <button className="secundario" disabled={ocupado} onClick={() => executar(() => ponte.removerExtensao())}>Remover</button>
                ) : (
                  <button className="primario" disabled={ocupado || !estado.gnomeDisponivel} onClick={() => executar(() => ponte.instalarExtensao())}>Instalar</button>
                )}
              </header>
              {!estado.gnomeDisponivel && <p className="ajuda" style={{ padding: "0 18px 14px" }}>O GNOME Shell não foi encontrado neste computador.</p>}
            </section>
            {estado.timerAtivo === false && estado.extensaoInstalada && (
              <Aviso tipo="atencao">A extensão lê dados que o app atualiza ao fechar. Ligue a manutenção diária para mantê-los em dia.</Aviso>
            )}
          </>
        )}
      </Carregamento>
    </>
  );
}
