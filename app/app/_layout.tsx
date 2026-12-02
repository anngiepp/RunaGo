import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useFonts } from 'expo-font';
import * as WebBrowser from 'expo-web-browser';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Button, Cargando, EstadoVista, Screen } from '@/components';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { FavoritosProvider } from '@/context/FavoritosContext';
import { useVentana } from '@/hooks/useVentana';
import { colors, fonts, fuentesACargar } from '@/theme';

SplashScreen.preventAutoHideAsync();
// Cierra la ventanita de Google cuando vuelve con la respuesta (web)
WebBrowser.maybeCompleteAuthSession();

function Navegacion() {
  const { usuario, estado, reintentar } = useAuth();

  if (estado === 'cargando') {
    return (
      <Screen
        tono="rosado"
        centrado
        scroll={false}
        estiloContenido={{ justifyContent: 'center', alignItems: 'center' }}
      >
        <Cargando mensaje="Revisando tu sesión..." />
      </Screen>
    );
  }

  if (estado === 'error') {
    return (
      <Screen tono="rosado" centrado anchoMaximo={480}>
        <EstadoVista
          icono="cloud"
          texto="Algo salió"
          acento="mal"
          mensaje="No pudimos abrir tu sesión. Revisa tu conexión a internet e inténtalo otra vez."
        >
          <Button titulo="Reintentar" iconoIzquierda="retry" onPress={reintentar} />
        </EstadoVista>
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
        contentStyle: { backgroundColor: '#FFF8F4' },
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
        <Stack.Screen name="organizador/nuevo" options={{ title: 'Nuevo evento' }} />
        <Stack.Screen name="organizador/[id]" options={{ title: 'Editar evento' }} />
        <Stack.Screen name="organizador/rutas" />
        <Stack.Screen name="organizador/ruta/nueva" />
        <Stack.Screen name="organizador/ruta/[id]" />
      </Stack.Protected>
      <Stack.Protected guard={(esExplorador && !necesitaIntereses) || esOrganizador}>
        <Stack.Screen name="membresia" options={{ title: 'Membresía' }} />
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
  const { escala } = useVentana();

  useEffect(() => {
    if (listo) {
      SplashScreen.hideAsync();
    }
  }, [listo]);

  // En web aplica la escala del tema a toda la página (también a los modales)
  useEffect(() => {
    if (Platform.OS === 'web') {
      document.documentElement.style.zoom = escala === 1 ? '' : String(escala);
    }
  }, [escala]);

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
