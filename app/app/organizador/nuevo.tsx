import { View } from 'react-native';
import { FormularioEvento, NavOrganizador, Screen } from '@/components';
import { useEsMovil } from '@/hooks/useEsMovil';
import { volverAlPanel } from '@/lib/navegacion';
import { valoresIniciales } from '@/lib/formularioEvento';
import { crearEvento } from '@/services/organizador';

export default function NuevoEventoScreen() {
  const esMovil = useEsMovil();
  return (
    <View style={{ flex: 1 }}>
      <Screen
        scroll={!esMovil}
        tono="lavanda"
        pestanas={!esMovil}
        anchoMaximo={esMovil ? undefined : 1440}
        estiloContenido={
          esMovil ? { paddingHorizontal: 0 } : { paddingHorizontal: 56, paddingBottom: 40 }
        }
      >
        <FormularioEvento
          nuevo
          inicial={valoresIniciales()}
          tituloBoton="Publicar evento"
          onGuardar={async (datos) => {
            await crearEvento(datos);
            volverAlPanel();
          }}
        />
      </Screen>
      {esMovil ? null : <NavOrganizador activa="crear" />}
    </View>
  );
}
