import { StyleSheet, View } from 'react-native';
import { NavOrganizador, Screen } from '@/components';
import { FormularioRuta } from '@/components/FormularioRuta';
import { useEsMovil } from '@/hooks/useEsMovil';
import { volverAMisRutas } from '@/lib/navegacion';
import { crearRuta } from '@/services/organizador';

export default function NuevaRutaScreen() {
  const esMovil = useEsMovil();
  return (
    <View style={styles.flex}>
      <Screen
        tono="lavanda"
        pestanas
        anchoMaximo={esMovil ? undefined : 1440}
        estiloContenido={esMovil ? styles.movil : styles.web}
      >
        <FormularioRuta
          tituloBoton="Publicar ruta"
          onGuardar={async (datos) => {
            await crearRuta(datos);
            volverAMisRutas();
          }}
        />
      </Screen>
      <NavOrganizador activa="rutas" />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  movil: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 120 },
  web: { paddingHorizontal: 56, paddingBottom: 40 },
});
