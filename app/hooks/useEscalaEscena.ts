import { useState } from 'react';
import { type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useVentana } from './useVentana';

type Medida = { total: number; escala: number };

// Achica la ilustración de una pantalla (no el formulario) para que todo entre sin scroll.
// - medirContenido: en el contenedor de TODO el contenido (incluida la ilustración)
// - medirResto: en lo que va encima de la ilustración, si ella sola define el alto (web)
export function useEscalaEscena(altoEscena: number, { minimo = 0.55, maximo = 1, extra = 0 } = {}) {
  const { height } = useVentana();
  const insets = useSafeAreaInsets();
  const [medida, setMedida] = useState<Medida>();

  // Se guarda con qué escala se midió, así el resto sigue bien aunque el alto de la escena cambie
  const resto = medida && medida.total - altoEscena * medida.escala;
  const disponible = height - insets.top - insets.bottom - extra;
  const escala =
    resto === undefined
      ? maximo
      : Math.max(Math.min(minimo, maximo), Math.min(maximo, (disponible - resto) / altoEscena));

  function guardar(nueva: Medida) {
    if (!medida || Math.abs(nueva.total - medida.total) > 1 || nueva.escala !== medida.escala) {
      setMedida(nueva);
    }
  }

  return {
    escala,
    medirContenido: (e: LayoutChangeEvent) =>
      guardar({ total: e.nativeEvent.layout.height, escala }),
    medirResto: (e: LayoutChangeEvent) =>
      guardar({ total: e.nativeEvent.layout.height, escala: 0 }),
  };
}
