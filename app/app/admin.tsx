import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import {
  Alerta,
  Brillo,
  Button,
  Fondo,
  Icono,
  Input,
  Logo,
  SoloEscritorio,
  Titulo,
} from '@/components';
import { useEsMovil } from '@/hooks/useEsMovil';
import { useAuth } from '@/context/AuthContext';
import { fonts, vertical, vidrio } from '@/theme';
import { Aparecer } from '@/components/Animaciones';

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
    <View style={styles.raiz}>
      <Fondo
        tono="plata"
        burbujas={[
          { tamano: 76, x: '94%', y: '66%' },
          { tamano: 38, x: 40, y: '78%' },
        ]}
      />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.cabecera}>
          <Logo />
        </View>
        <View style={styles.centro}>
          <Aparecer visible>
          <View style={[styles.tarjeta, vidrio]}>
            <View style={[styles.escudo, vertical('#EEF2F7', '#9FB4CF')]}>
              <Brillo />
              <Icono nombre="shield" tamano={30} color="#2B4566" grosor={2.2} />
            </View>
            <View style={[styles.aviso, vertical('#DCE5F0', '#C3D2E4')]}>
              <Icono nombre="lock" tamano={13} color="#2B4566" grosor={2.4} />
              <Text style={styles.textoAviso}>Solo personal autorizado</Text>
            </View>
            <Titulo
              texto="Panel de"
              acento="administración"
              color="pizarra"
              tamano={36}
              saltoAntes
              style={styles.centrado}
            />
            <Text style={styles.intro}>Ingresa con tu cuenta de administrador de RunaGo.</Text>
            <View style={styles.campos}>
              {error ? <Alerta mensaje={error} /> : null}
              <Input
                etiqueta="Correo de administrador"
                etiquetaNormal
                icono="mail"
                colorIcono="#2B4566"
                placeholder="admin@runago.pe"
                value={correo}
                onChangeText={setCorreo}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />
              <Input
                etiqueta="Contraseña"
                etiquetaNormal
                icono="lock"
                colorIcono="#2B4566"
                placeholder="••••••••••"
                contrasena
                value={contrasena}
                onChangeText={setContrasena}
                autoComplete="current-password"
                onSubmitEditing={entrar}
                returnKeyType="go"
              />
              <Button
                titulo="Ingresar al panel →"
                tamano="lg"
                variante="azul"
                cargando={cargando}
                onPress={entrar}
              />
              <View style={styles.nota}>
                <Icono nombre="shield" tamano={16} color="#5A7AA0" />
                <Text style={styles.textoNota}>
                  Hay un límite de intentos de ingreso. Si no eres parte del equipo, vuelve a
                  RunaGo.
                </Text>
              </View>
            </View>
            <Text style={styles.volver} onPress={() => router.replace('/')}>
              ← Volver a RunaGo
            </Text>
          </View>
          </Aparecer>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Recorta los adornos que quedan fuera de la pantalla (si no, la página entera hace scroll)
  raiz: { flex: 1, overflow: 'hidden' },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingBottom: 16 },
  cabecera: { paddingVertical: 20, paddingHorizontal: 56 },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tarjeta: {
    width: 464,
    borderRadius: 34,
    paddingVertical: 38,
    paddingHorizontal: 40,
    alignItems: 'center',
  },
  escudo: {
    width: 78,
    height: 78,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    boxShadow: '0px 10px 22px rgba(60,90,130,0.25)',
  },
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    marginTop: 18,
    marginBottom: 10,
  },
  textoAviso: { fontFamily: fonts.extrabold, fontSize: 12, color: '#2B4566' },
  centrado: { textAlign: 'center' },
  intro: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: '#7A6874',
    marginTop: 8,
    marginBottom: 20,
    textAlign: 'center',
  },
  campos: { alignSelf: 'stretch', gap: 14 },
  nota: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  textoNota: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: 11.5,
    lineHeight: 16,
    color: '#7A6874',
  },
  volver: { fontFamily: fonts.extrabold, fontSize: 13, color: '#4E8A2A', marginTop: 18 },
});
