import { describe, expect, it } from "vitest";
import { gerarServico, gerarTimer } from "./unidades-systemd";

describe("unidades do systemd", () => {
  it("o serviço roda o executável como Node, com caminhos entre aspas", () => {
    const servico = gerarServico("/opt/Financas/financas", "/opt/Financas/resources/manutencao/main.cjs");
    expect(servico).toContain('ExecStart="/opt/Financas/financas" "/opt/Financas/resources/manutencao/main.cjs"');
    expect(servico).toContain("Environment=ELECTRON_RUN_AS_NODE=1");
    expect(servico).toContain("Type=oneshot");
  });

  it("protege espaços, aspas e % nos caminhos", () => {
    expect(gerarServico("/home/ana lima/app", '/x/"y"%h')).toContain('ExecStart="/home/ana lima/app" "/x/\\"y\\"%%h"');
  });

  it("o timer é diário, recupera execuções perdidas e liga com timers.target", () => {
    const timer = gerarTimer();
    expect(timer).toMatch(/OnCalendar=daily/);
    expect(timer).toMatch(/Persistent=true/);
    expect(timer).toMatch(/WantedBy=timers.target/);
  });
});
