import type { Sugestao, TipoDeSugestao } from "@financas/core";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { formatarMes, formatarReais } from "../formatacao";
import { t } from "../i18n";

/** O texto de cada sugestão, traduzido aqui com os números que o núcleo calculou. */
function texto({ codigo, dados }: Sugestao): string {
  const n = (campo: string) => Number(dados[campo]);
  const s = (campo: string) => String(dados[campo]);
  const reais = (campo: string) => formatarReais(n(campo));
  switch (codigo) {
    case "no_vermelho": return t("O mês fecha no vermelho em {valor}. Reduza gastos ou adie compras para fechar no positivo.", { valor: reais("excessoCentavos") });
    case "renda_apertada": return t("{pct}% da renda já está comprometida. Evite novos gastos até o mês acabar.", { pct: n("percentual") });
    case "muito_parcelamento": return t("Os parcelamentos pesam {pct}% da renda ({quantidade} compras, {valor}). Evite parcelar novas compras até esse peso baixar.", { pct: n("percentual"), quantidade: n("quantidade"), valor: reais("valorCentavos") });
    case "gasto_fixo_alto": return t("Os gastos fixos levam {pct}% da renda ({valor}). Reveja assinaturas e contratos que dá para cortar.", { pct: n("percentual"), valor: reais("valorCentavos") });
    case "categoria_concentra": return t("{categoria} concentra {pct}% dos gastos do mês ({valor}). É onde um corte rende mais.", { categoria: s("categoria"), pct: n("percentual"), valor: reais("valorCentavos") });
    case "mes_acima_da_media": return t("O mês gasta {pct}% a mais que a média dos 3 anteriores ({valor}).", { pct: n("percentual"), valor: reais("diferencaCentavos") }) + (dados.principal ? ` ${t("O que mais puxou: {nome}.", { nome: s("principal") })}` : "");
    case "cartao_concentra": return t("O cartão {cartao} tem {pct}% das faturas do mês. Vale conferir se o limite e o uso dele fazem sentido.", { cartao: s("cartao"), pct: n("percentual") });
    case "reserva_baixa": return t("O acumulado cobre só {meses} mês de gastos. Crie uma meta de reserva de emergência e guarde um pouco todo mês.", { meses: n("meses") });
    case "recebiveis_atrasados": return t("{valor} que outras pessoas deviam já está atrasado. Cobrar isso melhora o caixa sem cortar nada.", { valor: reais("valorCentavos") });
    case "parcelas_terminando": return t("{quantidade} parcelamento(s) terminam até {mes} e liberam {valor} por mês.", { quantidade: n("quantidade"), mes: formatarMes(s("ate")), valor: reais("valorCentavos") });
    case "tudo_certo": return t("Nada preocupante neste mês: os gastos estão dentro do costume e sobra espaço na renda.");
  }
}

const ROTULO: Record<TipoDeSugestao, string> = { alerta: "Alerta", dica: "Dica", positivo: "Boa notícia" };
const CLASSE: Record<TipoDeSugestao, string> = { alerta: "chip situacao atrasado", dica: "chip situacao", positivo: "chip situacao pago" };

/** O que mais pesa na saúde financeira do mês e o que dá para fazer, em ordem de gravidade. */
export function Sugestoes({ mes }: { mes: string }) {
  const { dados: lista } = usarDados(() => api.sugestoes(mes), [mes]);
  if (!lista || lista.length === 0) return null;

  return (
    <>
      <h2>{t("Sugestões para melhorar")}</h2>
      <ul className="lista sugestoes">
        {lista.map((sugestao) => (
          <li key={sugestao.codigo}>
            <span className={CLASSE[sugestao.tipo]}>{t(ROTULO[sugestao.tipo])}</span>
            <span>{texto(sugestao)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
