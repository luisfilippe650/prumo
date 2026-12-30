export type CodigoDeErro = "nao_encontrado" | "invalido";

/** Erro esperado: o pedido não faz sentido para as regras do app. */
export class ErroDeNegocio extends Error {
  constructor(
    readonly codigo: CodigoDeErro,
    mensagem: string,
  ) {
    super(mensagem);
    this.name = "ErroDeNegocio";
  }
}
