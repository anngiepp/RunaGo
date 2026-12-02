import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Alerta, Brillo, Button, Checkbox, Fondo, Icono, Input, Logo, Titulo } from '@/components';
import { BurbujaFoto, Nube, Rayo, fotos } from '@/components/EscenaBienvenida';
import { EscenaEscalada } from '@/components/EscenaEscalada';
import { BurbujaSuelta } from '@/components/Fondo';
import { useEscalaEscena } from '@/hooks/useEscalaEscena';
import { useAuth } from '@/context/AuthContext';
import { useEsMovil } from '@/hooks/useEsMovil';
import { ApiError } from '@/lib/api';
import { estiloDeCategoria } from '@/lib/categorias';
import { volver } from '@/lib/navegacion';
import { fondoCss, fonts, layout, type NombreIcono, vertical, vidrio } from '@/theme';
import { Aparecer } from '@/components/Animaciones';
import { BotonGoogle, SeparadorO, googleDisponible } from '@/components/BotonGoogle';

const LILA = '#8F68D8';

export default function LoginScreen() {
  // Las burbujas de arriba se achican si la pantalla es baja, para que el login no tenga scroll
  const escenaMovil = useEscalaEscena(250, { extra: 18, minimo: 0.3 });
  const escenaWeb = useEscalaEscena(640, { extra: 50 });
  const esMovil = useEsMovil();
  const { iniciarSesion, iniciarSesionGoogle } = useAuth();
  const [conGoogle, setConGoogle] = useState(false);
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [recordar, setRecordar] = useState(true);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [credencialesMalas, setCredencialesMalas] = useState(false);
  const [faltantes, setFaltantes] = useState({ correo: '', contrasena: '' });

  function cambiar(campo: 'correo' | 'contrasena', valor: string, setter: (v: string) => void) {
    setter(valor);
    setFaltantes((actuales) => ({ ...actuales, [campo]: '' }));
    setCredencialesMalas(false);
  }

  async function entrar() {
    const vacios = {
      correo: correo.trim() ? '' : 'Ingresa tu usuario o correo',
      contrasena: contrasena ? '' : 'Ingresa tu contraseña',
    };
    setFaltantes(vacios);
    setError('');
    setCredencialesMalas(false);
    if (vacios.correo || vacios.contrasena) return;

    setCargando(true);
    try {
      await iniciarSesion(correo.trim(), contrasena, recordar);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ocurrió un error inesperado');
      setCredencialesMalas(e instanceof ApiError && e.status === 401);
      setCargando(false);
    }
  }

  async function entrarConGoogle(idToken: string) {
    setConGoogle(true);
    setError('');
    try {
      await iniciarSesionGoogle(idToken);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos entrar con Google');
      setConGoogle(false);
    }
  }

  const formulario = (
    <View style={styles.formulario}>
      {error ? <Alerta mensaje={error} /> : null}
      <Input
        etiqueta="Usuario o correo"
        etiquetaNormal
        icono="user"
        colorIcono={LILA}
        placeholder="mica_enruta o tu_nombre@circuito.pe"
        value={correo}
        onChangeText={(v) => cambiar('correo', v, setCorreo)}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="username"
        error={faltantes.correo}
        invalido={credencialesMalas}
        returnKeyType="next"
      />
      <Input
        etiqueta="Contraseña"
        etiquetaNormal
        icono="lock"
        colorIcono={LILA}
        placeholder="••••••••"
        contrasena
        value={contrasena}
        onChangeText={(v) => cambiar('contrasena', v, setContrasena)}
        autoComplete="current-password"
        error={faltantes.contrasena}
        invalido={credencialesMalas}
        onSubmitEditing={entrar}
        returnKeyType="go"
      />
      <View style={styles.filaRecordar}>
        <Checkbox etiqueta="Recordarme" marcado={recordar} onCambiar={setRecordar} />
        <Text style={styles.olvido} onPress={() => router.push('/recuperar')}>
          ¿Olvidaste tu contraseña?
        </Text>
      </View>
      <Button titulo="Entrar a RunaGo →" tamano="lg" cargando={cargando} onPress={entrar} />
      {googleDisponible ? (
        <>
          <SeparadorO />
          <BotonGoogle onToken={entrarConGoogle} cargando={conGoogle} />
        </>
      ) : null}
      <Text style={styles.textoPie}>
        ¿Aún no tienes cuenta?{' '}
        <Text style={styles.enlace} onPress={() => router.replace('/registro')}>
          Crear cuenta →
        </Text>
      </Text>
    </View>
  );

  if (esMovil) {
    return (
      <View style={styles.raiz}>
        <Fondo
          tono="acceso"
          burbujas={[
            { tamano: 50, x: 330, y: 520 },
            { tamano: 26, x: -8, y: 640 },
            { tamano: 40, x: 350, y: 780 },
          ]}
        />
        <Rayo x={10} y={-40} ancho={70} alto={500} giro={28} />
        <Rayo x={90} y={-60} ancho={40} alto={500} giro={22} />
        <Nube x={170} y={70} ancho={260} alto={90} />
        <Nube x={-60} y={250} ancho={220} alto={80} />
        <Nube x={200} y={300} ancho={240} alto={80} />
        <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
          <ScrollView
            contentContainerStyle={styles.scrollMovil}
            keyboardShouldPersistTaps="handled"
          >
            <View onLayout={escenaMovil.medirContenido}>
              <View style={styles.cabeceraMovil}>
                <Pressable
                  onPress={volver}
                  accessibilityRole="button"
                  accessibilityLabel="Volver"
                  style={[styles.redondo, vidrio]}
                >
                  <Brillo redondo />
                  <Icono nombre="back" tamano={19} color="#3A2E39" />
                </Pressable>
                <Logo />
                <View style={styles.redondoVacio} />
              </View>
              <EscenaEscalada
                escala={escenaMovil.escala}
                ancho={390}
                alto={250}
                style={styles.centrada}
              >
                <View style={styles.escenaMovil}>
                  <BurbujaFoto foto={fotos.mercado} tamano={96} style={{ left: 40, top: 30 }} />
                  <BurbujaFoto foto={fotos.jazz} tamano={120} style={{ left: 220, top: 10 }} />
                  <BurbujaFoto foto={fotos.caminata} tamano={78} style={{ left: 150, top: 140 }} />
                  <BurbujaSuelta tamano={30} style={{ left: 20, top: 170, zIndex: 3 }} />
                  <BurbujaSuelta tamano={18} style={{ left: 330, top: 170, zIndex: 3 }} />
                  <BurbujaSuelta tamano={14} style={{ left: 150, top: 30, zIndex: 3 }} />
                  <View style={[styles.chipPlanes, vidrio]}>
                    <Text style={styles.textoChipPlanes}>♥ Tus planes te esperan</Text>
                  </View>
                </View>
              </EscenaEscalada>
              <View style={[styles.tarjetaMovil, vidrio]}>
                <Titulo
                  texto={'¡Hola de nuevo!\nentra al'}
                  acento="mapa"
                  color="lila"
                  tamano={27}
                />
                <Text style={styles.introMovil}>
                  Retoma tus planes guardados y tu ruta del finde.
                </Text>
                {formulario}
              </View>
              <Text style={styles.seguro}>Comunidad segura · Cero spam</Text>
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>
    );
  }

  const tiles: {
    icono: NombreIcono;
    degradado: [string, string];
    x: number;
    y: number;
    giro: number;
  }[] = [
    { icono: 'jazz', degradado: ['#E6F3FC', '#8FC6EA'], x: 415, y: 40, giro: -8 },
    { icono: 'ferias', degradado: ['#FFF4D6', '#F2CC6B'], x: 730, y: 300, giro: 10 },
    { icono: 'arte', degradado: ['#FDE6EE', '#EE9FBD'], x: 20, y: 330, giro: -6 },
  ];
  const chips = [
    { texto: 'Jazz', x: 80, y: 220 },
    { texto: 'Arte urbano', x: 590, y: 210 },
    { texto: 'Deporte', x: 110, y: 540 },
    { texto: 'Gastronomía', x: 590, y: 575 },
  ];
  const destellos = [
    { x: 760, y: 180, t: 16 },
    { x: 1350, y: 520, t: 14 },
    { x: 820, y: 560, t: 20 },
    { x: 1180, y: 820, t: 14 },
  ];

  return (
    <View style={styles.raiz}>
      <Fondo
        tono="acceso"
        burbujas={[
          { tamano: 90, x: 640, y: 820 },
          { tamano: 40, x: 560, y: 40 },
        ]}
      />
      {destellos.map((d, i) => (
        <Text key={i} style={[styles.destello, { left: d.x, top: d.y, fontSize: d.t }]}>
          ✦
        </Text>
      ))}
      <ScrollView contentContainerStyle={styles.scrollWeb} keyboardShouldPersistTaps="handled">
        <View style={styles.cabeceraWeb} onLayout={escenaWeb.medirResto}>
          <Pressable onPress={volver} accessibilityRole="button" style={[styles.pastilla, vidrio]}>
            <Brillo />
            <Text style={styles.textoPastilla}>← Volver a explorar</Text>
          </Pressable>
          <View style={styles.logoCentro}>
            <Logo />
          </View>
        </View>
        <View style={styles.principal}>
          <Aparecer visible>
            <View style={[styles.tarjetaWeb, vidrio]}>
              <View
                style={[
                  styles.velo,
                  fondoCss('linear-gradient(180deg, rgba(214,195,250,0.35), rgba(255,255,255,0))'),
                ]}
              />
              <BurbujaSuelta tamano={70} style={{ right: -20, top: -20 }} />
              <Titulo texto={'¡Hola de nuevo!\nentra al'} acento="mapa" color="lila" tamano={44} />
              <Text style={styles.introWeb}>
                Tus planes guardados y tu ruta del finde te esperan.
              </Text>
              {formulario}
              <Text style={styles.seguroWeb}>Comunidad segura · Cero spam</Text>
            </View>
          </Aparecer>
          <EscenaEscalada
            escala={escenaWeb.escala}
            ancho={820}
            alto={640}
            style={styles.escenaEscaladaWeb}
          >
            <View style={styles.escenaWeb}>
              <View
                style={[
                  styles.sombraEscena,
                  fondoCss(
                    'radial-gradient(ellipse, rgba(255,255,255,0.75), rgba(255,255,255,0) 70%)',
                  ),
                ]}
              />
              <Svg width={820} height={640} viewBox="0 0 820 640" style={styles.lineasEscena}>
                <Path
                  d="M140 120 C 260 120, 300 220, 395 290 S 600 140, 640 130 M395 290 C 300 400, 200 420, 150 460 M395 290 C 520 420, 600 440, 640 475"
                  stroke="#FFFFFF"
                  strokeWidth={3}
                  strokeDasharray="2 10"
                  strokeLinecap="round"
                  fill="none"
                  opacity={0.95}
                />
              </Svg>
              {tiles.map((t) => (
                <View
                  key={t.icono}
                  style={[
                    styles.tile,
                    { left: t.x, top: t.y, transform: [{ rotate: `${t.giro}deg` }] },
                    vertical(t.degradado[0], t.degradado[1]),
                  ]}
                >
                  <Brillo />
                  <Icono nombre={t.icono} tamano={26} color="#2F2A3A" />
                </View>
              ))}
              <BurbujaFoto
                foto={fotos.mercado}
                tamano={280}
                relleno={9}
                tinte="lila"
                style={{ left: 250, top: 150 }}
              />
              <BurbujaFoto
                foto={fotos.jazz}
                tamano={150}
                relleno={9}
                tinte="lila"
                style={{ left: 60, top: 40 }}
              />
              <BurbujaFoto
                foto={fotos.arte}
                tamano={130}
                relleno={9}
                tinte="lila"
                style={{ left: 570, top: 60 }}
              />
              <BurbujaFoto
                foto={fotos.caminata}
                tamano={120}
                relleno={9}
                tinte="lila"
                style={{ left: 90, top: 400 }}
              />
              <BurbujaFoto
                foto={fotos.cafe}
                tamano={150}
                relleno={9}
                tinte="lila"
                style={{ left: 560, top: 400 }}
              />
              {[
                { t: 44, x: 470, y: 70 },
                { t: 26, x: 230, y: 110 },
                { t: 60, x: 260, y: 520 },
                { t: 20, x: 700, y: 330 },
                { t: 30, x: 30, y: 290 },
              ].map((b, i) => (
                <BurbujaSuelta key={i} tamano={b.t} style={{ left: b.x, top: b.y, zIndex: 3 }} />
              ))}
              <View style={[styles.cartel, vidrio]}>
                <Text style={styles.tituloCartel}>♥ Tus planes te esperan</Text>
                <Text style={styles.textoCartel}>Ferias, jazz, rutas y cafés de autor</Text>
              </View>
              {chips.map((c) => {
                const cat = estiloDeCategoria(c.texto);
                return (
                  <Text
                    key={c.texto}
                    style={[
                      styles.chip,
                      { left: c.x, top: c.y, backgroundColor: cat.fondo, color: cat.texto },
                    ]}
                  >
                    {c.texto}
                  </Text>
                );
              })}
            </View>
          </EscenaEscalada>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Recorta los adornos que quedan fuera de la pantalla (si no, la página entera hace scroll)
  raiz: { flex: 1, overflow: 'hidden' },
  flex: { flex: 1 },
  formulario: { gap: 14 },
  formularioWeb: { gap: 18 },
  filaRecordar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 4,
  },
  olvido: { fontFamily: fonts.extrabold, fontSize: 12.5, color: LILA },
  textoPie: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: '#7A6874',
    textAlign: 'center',
    marginTop: 2,
  },
  enlace: { fontFamily: fonts.extrabold, color: '#4E8A2A' },
  scrollMovil: { paddingBottom: 18 },
  cabeceraMovil: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 18,
    zIndex: 5,
  },
  redondo: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  redondoVacio: { width: 42 },
  escenaMovil: { height: 250, width: 390 },
  centrada: { alignSelf: 'center' },
  escenaEscaladaWeb: { flexShrink: 1 },
  chipPlanes: {
    position: 'absolute',
    left: 216,
    top: 186,
    zIndex: 4,
    paddingVertical: 5,
    paddingHorizontal: 11,
    borderRadius: 999,
  },
  textoChipPlanes: { fontFamily: fonts.bold, fontSize: 11.5, color: '#3A2E39' },
  tarjetaMovil: { marginHorizontal: 16, marginBottom: 14, borderRadius: 28, padding: 18 },
  introMovil: {
    fontFamily: fonts.semibold,
    fontSize: 13.5,
    color: '#7A6874',
    marginTop: 8,
    marginBottom: 16,
  },
  seguro: { fontFamily: fonts.semibold, fontSize: 11, color: '#7A6874', textAlign: 'center' },
  destello: {
    position: 'absolute',
    color: '#FFFFFF',
    textShadowColor: '#E6D4FF',
    textShadowRadius: 10,
  },
  scrollWeb: { flexGrow: 1, paddingBottom: 40 },
  cabeceraWeb: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 24,
    paddingHorizontal: 56,
  },
  logoCentro: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  pastilla: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 999,
    overflow: 'hidden',
    zIndex: 2,
  },
  textoPastilla: { fontFamily: fonts.bold, fontSize: 13, color: '#3A2E39' },
  principal: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 40,
    paddingHorizontal: 56,
    paddingTop: 10,
    maxWidth: layout.anchoWeb,
    width: '100%',
    alignSelf: 'center',
  },
  tarjetaWeb: {
    width: 520,
    borderRadius: 34,
    paddingVertical: 22,
    paddingHorizontal: 36,
    overflow: 'hidden',
  },
  velo: { position: 'absolute', left: 0, right: 0, top: 0, height: 110 },
  introWeb: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: '#7A6874',
    marginTop: 10,
    marginBottom: 24,
  },
  seguroWeb: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: '#7A6874',
    textAlign: 'center',
    marginTop: 10,
  },
  escenaWeb: { width: 820, height: 640 },
  sombraEscena: {
    position: 'absolute',
    left: 180,
    top: 520,
    width: 480,
    height: 90,
    borderRadius: 999,
    zIndex: 1,
  },
  lineasEscena: { position: 'absolute', left: 0, top: 0, zIndex: 2 },
  tile: {
    position: 'absolute',
    zIndex: 4,
    width: 62,
    height: 62,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    boxShadow: '0px 6px 12px rgba(0,0,0,0.1), inset 0px -5px 10px rgba(0,0,0,0.06)',
  },
  cartel: {
    position: 'absolute',
    left: 275,
    top: 500,
    zIndex: 4,
    borderRadius: 24,
    paddingVertical: 16,
    paddingHorizontal: 22,
    width: 250,
    alignItems: 'center',
  },
  tituloCartel: { fontFamily: fonts.extrabold, fontSize: 18, color: '#3A2E39' },
  textoCartel: { fontFamily: fonts.semibold, fontSize: 12.5, color: '#7A6874', marginTop: 4 },
  chip: {
    position: 'absolute',
    zIndex: 4,
    fontFamily: fonts.bold,
    fontSize: 12,
    paddingVertical: 5,
    paddingHorizontal: 11,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    boxShadow: '0px 3px 6px rgba(0,0,0,0.08)',
  },
});
