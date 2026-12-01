import { FormularioEvento, Screen } from '@/components';
import { useEsMovil } from '@/hooks/useEsMovil';
import { volverAlPanel } from '@/lib/navegacion';
import { valoresIniciales } from '@/lib/formularioEvento';
import { crearEvento } from '@/services/organizador';

export default function NuevoEventoScreen() {
  const esMovil = useEsMovil();
  return (
    <Screen anchoMaximo={esMovil ? undefined : 880} bordes={['bottom']}>
      <FormularioEvento
        inicial={valoresIniciales()}
        tituloBoton="Publicar evento"
        onGuardar={async (datos) => {
          await crearEvento(datos);
          volverAlPanel();
        }}
      />
    </Screen>
  );
}
