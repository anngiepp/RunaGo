import { useEffect } from 'react';
import { Text } from 'react-native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Alerta, Button, Cargando, Screen } from '@/components';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { FavoritosProvider } from '@/context/FavoritosContext';
import { colors, fonts, fuentesACargar, text } from '@/theme';

SplashScreen.preventAutoHideAsync();

function Navegacion() {
  const { usuario, estado, reintentar } = useAuth();

  if (estado === 'cargando') {
    return <Cargando mensaje="Revisando tu sesión..." />;
  }

  if (estado === 'error') {
    return (
      <Screen centrado anchoMaximo={480}>
        <Text style={text.tituloMd}>No pudimos abrir tu sesión</Text>
        <Alerta mensaje="No pudimos conectar. Revisa tu internet e inténtalo de nuevo" />
        <Button titulo="Reintentar" onPress={reintentar} />
      </Screen>
    );
  }

  const esExplorador = usuario?.rol === 'EXPLORADOR';
  const esOrganizador = usuario?.rol === 'ORGANIZADOR';
  const necesitaIntereses = esExplorador && usuario.intereses.length === 0;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.fondo },
        headerStyle: { backgroundColor: '#FFF7E5' },
        headerShadowVisible: false,
        headerTintColor: colors.texto,
        headerTitleStyle: { fontFamily: fonts.extrabold, color: colors.texto },
      }}
    >
      <Stack.Protected guard={!usuario || necesitaIntereses}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={esExplorador && !necesitaIntereses}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="evento/[id]" />
        <Stack.Screen name="favoritos" />
        <Stack.Screen name="ruta/[id]" />
        <Stack.Screen name="ruta/sugerida/[indice]" />
        <Stack.Screen
          name="componentes"
          options={{ headerShown: true, title: 'Componentes (temporal)' }}
        />
      </Stack.Protected>
      <Stack.Protected guard={Boolean(usuario) && !esExplorador}>
        <Stack.Screen name="panel" />
      </Stack.Protected>
      <Stack.Protected guard={esOrganizador}>
        <Stack.Screen
          name="organizador/nuevo"
          options={{ headerShown: true, title: 'Nuevo evento' }}
        />
        <Stack.Screen
          name="organizador/[id]"
          options={{ headerShown: true, title: 'Editar evento' }}
        />
      </Stack.Protected>
      <Stack.Protected guard={(esExplorador && !necesitaIntereses) || esOrganizador}>
        <Stack.Screen name="membresia" options={{ headerShown: true, title: 'Membresía' }} />
      </Stack.Protected>
      {/* Sin guardia y al final: si fuera primera, el router la abriría después de cualquier login.
          La pantalla misma manda a cada quien a su lugar si ya tiene sesión */}
      <Stack.Screen name="admin" />
    </Stack>
  );
}

export default function RootLayout() {
  const [fuentesListas, errorFuentes] = useFonts(fuentesACargar);
  const listo = fuentesListas || errorFuentes;

  useEffect(() => {
    if (listo) {
      SplashScreen.hideAsync();
    }
  }, [listo]);

  if (!listo) {
    return <Cargando />;
  }

  return (
    <AuthProvider>
      <FavoritosProvider>
        <StatusBar style="dark" />
        <Navegacion />
      </FavoritosProvider>
    </AuthProvider>
  );
}
