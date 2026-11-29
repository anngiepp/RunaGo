import { useEffect, useState } from 'react';

// Devuelve el valor solo cuando deja de cambiar por un momento (para no buscar en cada tecla)
export function useRetrasado<T>(valor: T, milisegundos = 400) {
  const [retrasado, setRetrasado] = useState(valor);

  useEffect(() => {
    const temporizador = setTimeout(() => setRetrasado(valor), milisegundos);
    return () => clearTimeout(temporizador);
  }, [valor, milisegundos]);

  return retrasado;
}
