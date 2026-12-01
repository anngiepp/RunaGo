import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect } from 'expo-router';
import { Alerta, Button, Card, Input, Logo, Screen } from '@/components';
import { useAuth } from '@/context/AuthContext';
import { colors, radius, spacing, text } from '@/theme';

// Acceso de administración. No tiene enlaces en la app: solo se llega escribiendo /admin
export default function AdminLoginScreen() {
  const { usuario, iniciarSesionAdmin } = useAuth();
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  // Con sesión abierta no se muestra el formulario: cada quien va a su pantalla
  if (usuario) {
    return <Redirect href={usuario.rol === 'EXPLORADOR' ? '/(tabs)' : '/panel'} />;
  }

  async function entrar() {
    setError('');
    if (!correo.trim() || !contrasena) {
      setError('Ingresa tu correo y tu contraseña');
      return;
    }
    setCargando(true);
    try {
      await iniciarSesionAdmin(correo.trim(), contrasena);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ocurrió un error inesperado');
      setCargando(false);
    }
  }

  return (
    <Screen centrado anchoMaximo={440} bordes={['top', 'bottom']}>
      <Logo />
      <Card destacada style={styles.tarjeta}>
        <Text style={text.tituloMd}>Acceso de administración</Text>
        <View style={styles.aviso}>
          <Ionicons name="shield-checkmark-outline" size={20} color={colors.primario} />
          <Text style={[text.cuerpo, styles.flex]}>Solo personal autorizado</Text>
        </View>
        {error ? <Alerta mensaje={error} /> : null}
        <Input
          etiqueta="Correo electrónico"
          icono="at-outline"
          value={correo}
          onChangeText={setCorreo}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />
        <Input
          etiqueta="Contraseña"
          icono="lock-closed-outline"
          contrasena
          value={contrasena}
          onChangeText={setContrasena}
          autoComplete="current-password"
          onSubmitEditing={entrar}
          returnKeyType="go"
        />
        <Button titulo="Entrar al panel" cargando={cargando} onPress={entrar} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.crema,
  },
  flex: {
    flex: 1,
  },
});
