/** Textos das unidades de usuário do systemd que rodam a manutenção todo dia. */

export const NOME_DO_TIMER = "financas-manutencao.timer";
export const NOME_DO_SERVICO = "financas-manutencao.service";

/** No `ExecStart`, aspas protegem caminhos com espaço; `%` precisa ser dobrado. */
const citar = (texto: string) => `"${texto.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/%/g, "%%")}"`;

export function gerarServico(executavel: string, script: string): string {
  return `[Unit]
Description=Finanças: atualizar o painel e fazer o backup semanal

[Service]
Type=oneshot
Environment=ELECTRON_RUN_AS_NODE=1
ExecStart=${citar(executavel)} ${citar(script)}
Nice=10
`;
}

export function gerarTimer(): string {
  return `[Unit]
Description=Finanças: manutenção diária

[Timer]
OnCalendar=daily
# Se o computador estava desligado na hora, roda assim que ligar.
Persistent=true
RandomizedDelaySec=10min

[Install]
WantedBy=timers.target
`;
}
