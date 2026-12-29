import { somarMeses } from "@financas/core";
import { formatarMes } from "../formatacao";
import { t } from "../i18n";

export function NavegacaoDeMes({ mes, aoMudar }: { mes: string; aoMudar: (novoMes: string) => void }) {
  return (
    <div className="navegacao-de-mes">
      <button onClick={() => aoMudar(somarMeses(mes, -1))} aria-label={t("Mês anterior")}>‹</button>
      <span>{formatarMes(mes)}</span>
      <button onClick={() => aoMudar(somarMeses(mes, 1))} aria-label={t("Próximo mês")}>›</button>
    </div>
  );
}
