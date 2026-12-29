import { useEffect } from "react";

export interface MensagemFlutuante {
  texto: string;
  /** Ação opcional, por exemplo "Desfazer". */
  acao?: { rotulo: string; aoClicar: () => void };
}

const SEGUNDOS_NA_TELA = 8;

export function Toast({ mensagem, aoFechar }: { mensagem: MensagemFlutuante; aoFechar: () => void }) {
  useEffect(() => {
    const temporizador = setTimeout(aoFechar, SEGUNDOS_NA_TELA * 1000);
    return () => clearTimeout(temporizador);
  }, [mensagem, aoFechar]);

  return (
    <div className="toast" role="status" aria-live="polite">
      <span>{mensagem.texto}</span>
      {mensagem.acao && (
        <button
          onClick={() => {
            mensagem.acao?.aoClicar();
            aoFechar();
          }}
        >
          {mensagem.acao.rotulo}
        </button>
      )}
    </div>
  );
}
