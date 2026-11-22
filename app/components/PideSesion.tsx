import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAuth } from '@/context/AuthContext';
import { colors, spacing, text } from '@/theme';
import { Button } from './Button';

// Se muestra cuando la API responde 401: la sesión venció y hay que volver a ingresar
export function PideSesion() {
  const { cerrarSesion } = useAuth();

  return (
    <View style={styles.caja}>
      <Ionicons name="lock-closed-outline" size={36} color={colors.primario} />
      <Text style={text.subtitulo}>Inicia sesión para continuar</Text>
      <Text style={[text.cuerpo, styles.texto]}>
        Tu sesión venció. Vuelve a ingresar para ver tus favoritos, tu plan y tu perfil.
      </Text>
      <Button titulo="Iniciar sesión" onPress={cerrarSesion} />
    </View>
  );
}

const styles = StyleSheet.create({
  caja: {
    minHeight: 260,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  texto: {
    textAlign: 'center',
    color: colors.textoSuave,
  },
});
