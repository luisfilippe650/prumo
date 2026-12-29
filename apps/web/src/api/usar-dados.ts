import { useCallback, useEffect, useState } from "react";

interface Estado<T> {
  dados?: T;
  erro?: string;
  carregando: boolean;
}

/** Carrega dados da API ao abrir a tela e devolve `recarregar` para usar depois de uma alteração. */
export function usarDados<T>(carregar: () => Promise<T>, dependencias: unknown[] = []) {
  const [estado, setEstado] = useState<Estado<T>>({ carregando: true });

  const recarregar = useCallback(async () => {
    try {
      setEstado({ dados: await carregar(), carregando: false });
    } catch (erro) {
      setEstado({ erro: (erro as Error).message, carregando: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencias);

  useEffect(() => {
    void recarregar();
  }, [recarregar]);

  return { ...estado, recarregar };
}
