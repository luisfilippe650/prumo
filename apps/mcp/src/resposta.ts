import { ErroDeNegocio } from "@financas/core";

export interface RespostaMcp {
  [chave: string]: unknown;
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
}

/** O resultado das consultas é o mesmo JSON que a API devolve. Valores em dinheiro estão em centavos. */
export function respostaComDados(dados: unknown): RespostaMcp {
  return { content: [{ type: "text", text: JSON.stringify(dados, null, 2) }] };
}

export function respostaComTexto(texto: string): RespostaMcp {
  return { content: [{ type: "text", text: texto }] };
}

function respostaDeErro(mensagem: string): RespostaMcp {
  return { content: [{ type: "text", text: mensagem }], isError: true };
}

/** Erros esperados viram mensagem para o Claude ler; erros inesperados continuam estourando. */
export function comTratamentoDeErro<E>(ferramenta: (entrada: E) => RespostaMcp): (entrada: E) => RespostaMcp {
  return (entrada) => {
    try {
      return ferramenta(entrada);
    } catch (erro) {
      if (erro instanceof ErroDeNegocio) return respostaDeErro(erro.message);
      throw erro;
    }
  };
}
