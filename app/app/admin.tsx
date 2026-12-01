import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect } from 'expo-router';
import { Alerta, Button, Card, Input, Logo, Screen, SoloEscritorio } from '@/components';
import { useEsMovil } from '@/hooks/useEsMovil';
import { useAuth } from '@/context/AuthContext';
import { colors, degradados, fonts, radius, shadows, spacing, text } from '@/theme';

// Acceso de administración. No tiene enlaces en la app: solo se llega escribiendo /admin
export default function AdminLoginScreen() {
  const { usuario, iniciarSesionAdmin } = useAuth();
  const esMovil = useEsMovil();
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  // Con sesión abierta no se muestra el formulario: cada quien va a su pantalla
  if (usuario) {
    return <Redirect href={usuario.rol === 'EXPLORADOR' ? '/(tabs)' : '/panel'} />;
  }

  // Sin versión para celular
  if (esMovil || Platform.OS !== 'web') {
    return <SoloEscritorio />;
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
    <Screen centrado anchoMaximo={460} bordes={['top', 'bottom']} degradado="azul">
      <View style={styles.logo}>
        <Logo />
      </View>
      <Card style={styles.tarjeta}>
        <View style={[styles.escudo, degradados.azul, shadows.suave]}>
          <Ionicons name="shield-checkmark-outline" size={28} color={colors.blanco} />
        </View>
        <View style={styles.aviso}>
          <Ionicons name="lock-closed" size={13} color={colors.azul} />
          <Text style={styles.textoAviso}>Solo personal autorizado</Text>
        </View>
        <Text style={[text.tituloXl, styles.centro]} accessibilityRole="header">
          Acceso de <Text style={styles.acento}>administración</Text>
        </Text>
        {error ? <Alerta mensaje={error} /> : null}
        <View style={styles.campos}>
          <Input
            etiqueta="Correo electrónico"
            icono="mail-outline"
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
        </View>
        <Button
          titulo="Entrar al panel"
          iconoDerecha="arrow-forward"
          cargando={cargando}
          onPress={entrar}
          variante="azul"
          style={styles.boton}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: {
    alignItems: 'center',
  },
  tarjeta: {
    padding: spacing.xl - 8,
    gap: spacing.md,
    alignItems: 'center',
    borderRadius: 30,
  },
  escudo: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: spacing.sm + 4,
    borderRadius: radius.pill,
    backgroundColor: '#DCE6F2',
  },
  textoAviso: {
    fontFamily: fonts.extrabold,
    fontSize: 12,
    color: '#3E5F86',
  },
  centro: {
    textAlign: 'center',
  },
  acento: {
    color: colors.azul,
  },
  campos: {
    alignSelf: 'stretch',
    gap: spacing.md,
  },
  boton: {
    alignSelf: 'stretch',
  },
});
