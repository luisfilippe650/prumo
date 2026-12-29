import { useEffect, useRef, useState } from "react";
import { api } from "../api/cliente";
import { usarDados } from "../api/usar-dados";
import { formatarReais } from "../formatacao";

const CHAVE = "resumo.cartoes";

interface Escolha {
  /** Guarda quem está escondido (e não quem aparece), assim um cartão novo já aparece. */
  ocultos: number[];
}

export function CartoesDoMes({ mes }: { mes: string }) {
  const { dados: faturas } = usarDados(() => api.faturasPorConta(mes), [mes]);
  const [ocultos, setOcultos] = useState<number[]>([]);
  const [escolhendo, setEscolhendo] = useState(false);
  const carregou = useRef(false);

  useEffect(() => {
    void api
      .obterPreferencia<Escolha>(CHAVE)
      .then((guardado) => guardado && setOcultos(guardado.ocultos))
      .catch(() => undefined)
      .finally(() => {
        carregou.current = true;
      });
  }, []);

  function alternar(contaId: number) {
    const novos = ocultos.includes(contaId) ? ocultos.filter((id) => id !== contaId) : [...ocultos, contaId];
    setOcultos(novos);
    void api.salvarPreferencia(CHAVE, { ocultos: novos } satisfies Escolha).catch(() => undefined);
  }

  if (!faturas || faturas.length === 0) return null;
  const visiveis = faturas.filter((f) => !ocultos.includes(f.contaId));

  return (
    <section className="cartoes-do-mes" aria-label="Faturas por cartão">
      <div className="cartoes-cabecalho">
        <h2>Cartões</h2>
        <button className="link-discreto" aria-expanded={escolhendo} onClick={() => setEscolhendo(!escolhendo)}>
          {escolhendo ? "Pronto" : "Escolher cartões"}
        </button>
      </div>
      {escolhendo && (
        <div className="grupo painel-colunas">
          <p className="ajuda">Marque os cartões que quer ver no início.</p>
          <ul>
            {faturas.map((f) => (
              <li key={f.contaId}>
                <label>
                  <input type="checkbox" checked={!ocultos.includes(f.contaId)} onChange={() => alternar(f.contaId)} />
                  {f.nome}
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
      {visiveis.length === 0 ? (
        <p className="ajuda">Nenhum cartão selecionado.</p>
      ) : (
        <div className="cartoes-lista">
          {visiveis.map((f) => (
            <article className="cartao-fatura" key={f.contaId}>
              <span className="cartao-nome">{f.nome}</span>
              <strong>{formatarReais(f.faturaCentavos)}</strong>
              <small>
                {f.quantidadeDeCompras === 0
                  ? "Sem parcelas neste mês"
                  : f.pendenteCentavos === 0
                    ? "Fatura paga"
                    : `Falta pagar ${formatarReais(f.pendenteCentavos)} · vence dia ${f.diaVencimento}`}
              </small>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
