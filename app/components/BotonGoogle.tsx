import { useEffect } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import * as Google from 'expo-auth-session/providers/google';
import { Button } from './Button';
import { fonts } from '@/theme';

// Client ID públicos de Google (no son secretos: Google los muestra en la página de acceso)
const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const androidClientId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;

// Sin el Client ID de esta plataforma el botón no se muestra
export const googleDisponible = Boolean(Platform.OS === 'web' ? webClientId : androidClientId);

type Props = {
  onToken: (idToken: string) => void;
  cargando?: boolean;
};

// "Continuar con Google": abre la ventana de Google y devuelve el token para la API
export function BotonGoogle({ onToken, cargando = false }: Props) {
  const [solicitud, respuesta, abrir] = Google.useIdTokenAuthRequest({
    webClientId,
    androidClientId,
  });

  useEffect(() => {
    if (respuesta?.type === 'success' && respuesta.params.id_token) {
      onToken(respuesta.params.id_token);
    }
    // Solo cuando llega una respuesta nueva de Google
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [respuesta]);

  return (
    <Button
      titulo="Continuar con Google"
      variante="secundario"
      iconoIzquierda="google"
      cargando={cargando}
      deshabilitado={!solicitud}
      onPress={() => abrir()}
    />
  );
}

// Separador "o" entre el formulario y el botón de Google
export function SeparadorO() {
  return (
    <View style={styles.separador}>
      <View style={styles.linea} />
      <Text style={styles.o}>o</Text>
      <View style={styles.linea} />
    </View>
  );
}

const styles = StyleSheet.create({
  separador: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', gap: 10 },
  linea: { flex: 1, height: 1.5, backgroundColor: 'rgba(122,104,116,0.22)' },
  o: { fontFamily: fonts.bold, fontSize: 12, color: '#9A8893' },
});
