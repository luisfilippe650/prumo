import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { dataDeHoje, livrePorDia } from "@financas/core";
import { Notification } from "electron";
import { alertasPendentes, CHAVE_DOS_ALERTAS, validarAlertas, type SituacaoDoMes } from "./alertas";
import { telaEstaBloqueada } from "./bloqueio";
import { lerConfiguracaoDoPainel } from "./painel-config";

const SEGUNDOS_ENTRE_VERIFICACOES = 60;
const arquivoDosAvisos = () => join(homedir(), ".local/share/financas/alertas-enviados.json");

function lerAvisados(mes: string): string[] {
  try {
    const guardado = JSON.parse(readFileSync(arquivoDosAvisos(), "utf8")) as { mes?: string; chaves?: string[] };
    return guardado.mes === mes && Array.isArray(guardado.chaves) ? guardado.chaves : [];
  } catch {
    return []; // ainda não existe
  }
}

function guardarAvisados(mes: string, chaves: string[]): void {
  mkdirSync(dirname(arquivoDosAvisos()), { recursive: true });
  const temporario = `${arquivoDosAvisos()}.tmp`;
  writeFileSync(temporario, JSON.stringify({ mes, chaves }));
  renameSync(temporario, arquivoDosAvisos());
}

/**
 * Mostra os alertas de gasto, e só com a tela desbloqueada: bloqueado, o aviso espera (nada é marcado como visto)
 * e aparece na verificação seguinte depois do desbloqueio. Só funciona com o app aberto.
 */
export function iniciarMonitorDeAlertas(consultar: (caminho: string) => Promise<unknown>): { verificar: () => Promise<void>; parar: () => void } {
  let verificando = false;

  async function verificar(): Promise<void> {
    if (verificando) return;
    verificando = true;
    try {
      const configuracao = validarAlertas(await consultar(`/preferencias/${CHAVE_DOS_ALERTAS}`));
      if (!configuracao.ligado) return;
      if ((await telaEstaBloqueada()) === true) return;

      const mes = dataDeHoje().slice(0, 7);
      const saude = (await consultar(`/saude/${mes}`)) as SituacaoDoMes;
      const resumo = (await consultar(`/resumo/${mes}`)) as { sobra: number };
      const situacao: SituacaoDoMes = {
        ...saude,
        hoje: dataDeHoje(),
        livrePorDiaCentavos: livrePorDia(resumo.sobra, new Date()),
        orcamentos: (await consultar(`/orcamentos/${mes}`)) as SituacaoDoMes["orcamentos"],
      };
      const avisados = lerAvisados(situacao.mes);
      const alertas = alertasPendentes(situacao, configuracao, avisados, lerConfiguracaoDoPainel().idioma);
      for (const alerta of alertas) {
        new Notification({ title: alerta.titulo, body: alerta.texto }).show();
        avisados.push(...alerta.marcar);
      }
      if (alertas.length > 0) guardarAvisados(situacao.mes, avisados);
    } catch (erro) {
      console.error("verificação de alertas falhou:", erro);
    } finally {
      verificando = false;
    }
  }

  const relogio = setInterval(() => void verificar(), SEGUNDOS_ENTRE_VERIFICACOES * 1000);
  void verificar();
  return { verificar, parar: () => clearInterval(relogio) };
}
