import { useState } from 'react';
import { useFavoritos } from '@/context/FavoritosContext';
import { esLimitePlan } from '@/lib/api';
import { Button } from './Button';

type Props = {
  eventoId: number;
  onError?: (mensaje: string, esLimite: boolean) => void;
  corto?: boolean;
};

// "Agregar a mi plan" en verde hoja; cuando ya está en el plan queda en perla con el check
export function BotonPlan({ eventoId, onError, corto = false }: Props) {
  const { estaEnPlan, alternarPlan } = useFavoritos();
  const [ocupado, setOcupado] = useState(false);
  const enPlan = estaEnPlan(eventoId);

  async function alternar() {
    setOcupado(true);
    try {
      await alternarPlan(eventoId);
    } catch (e) {
      onError?.(e instanceof Error ? e.message : 'No pudimos cambiar tu plan', esLimitePlan(e));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Button
      titulo={enPlan ? 'En tu plan' : corto ? 'Al plan' : 'Agregar a mi plan'}
      variante={enPlan ? 'secundario' : 'primario'}
      iconoIzquierda={enPlan ? 'check' : 'plus'}
      colorIcono={enPlan ? '#4E8A2A' : undefined}
      cargando={ocupado}
      onPress={alternar}
    />
  );
}
