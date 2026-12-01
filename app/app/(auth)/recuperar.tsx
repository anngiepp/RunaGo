import { useState } from 'react';
import {
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alerta, Brillo, Button, Fondo, Icono, Logo, Titulo } from '@/components';
import { BurbujaFoto, fotos } from '@/components/EscenaBienvenida';
import { BloqueEscalado } from '@/components/EscenaEscalada';
import { useEscalaEscena } from '@/hooks/useEscalaEscena';
import { useEsMovil } from '@/hooks/useEsMovil';
import { volver } from '@/lib/navegacion';
import { fondoCss, fonts, vertical, vidrio, type NombreIcono } from '@/theme';

const TURQUESA = '#2AA898';
const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const pasos: { icono: NombreIcono; texto: string }[] = [
  { icono: 'pen', texto: 'Escribe' },
  { icono: 'send', texto: 'Enviado' },
  { icono: 'key', texto: 'Nueva clave' },
];

function Pasos({ grande = false }: { grande?: boolean }) {
  const t = grande ? 58 : 50;
  return (
    <View style={styles.pasos}>
      {pasos.map((p, i) => (
        <View key={p.texto} style={styles.filaPaso}>
          {i > 0 ? (
            <View style={[styles.puntos, { width: grande ? 44 : 34, marginTop: t / 2 }]} />
          ) : null}
          <View style={[styles.paso, { width: grande ? 96 : 78 }]}>
            <View
              style={[
                styles.tilePaso,
                { width: t, height: t, borderRadius: t / 3 },
                i === 0
                  ? [vertical('#C8F1EA', '#3FBFAE'), styles.tileActivo]
                  : vertical('#FFFFFF', '#E9EFEE'),
              ]}
            >
              <Brillo />
              <Icono nombre={p.icono} tamano={22} color={i === 0 ? '#FFFFFF' : '#B3A7B0'} />
            </View>
            <Text
              style={[
                styles.textoPaso,
                { fontSize: grande ? 12 : 11 },
                i === 0 && styles.textoPasoActivo,
              ]}
            >
              {p.texto}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function Ayuda() {
  return (
    <View style={[styles.ayuda, vidrio]}>
      <Text style={styles.tituloAyuda}>¿No te llega la postal?</Text>
      {[
        { icono: 'mail' as const, texto: 'Revisa tu bandeja de spam o promociones.' },
        { icono: 'clock' as const, texto: 'Podrás pedir otro enlace en 60 segundos.' },
      ].map((f) => (
        <View key={f.texto} style={styles.filaAyuda}>
          <View style={[styles.tic, vertical('#E3F7F3', '#A9E3DA')]}>
            <Icono nombre={f.icono} tamano={15} color="#1F8F81" />
          </View>
          <Text style={styles.textoAyuda}>{f.texto}</Text>
        </View>
      ))}
    </View>
  );
}

function Matasellos({ style }: { style: object }) {
  return (
    <View style={[styles.matasellos, style]}>
      <Text style={styles.textoMatasellos}>{'LIMA\n· 2026 ·\nPERÚ'}</Text>
    </View>
  );
}

// La recuperación por correo todavía no existe en la API: la vista se muestra completa y avisa al enviar
export default function RecuperarScreen() {
  const esMovil = useEsMovil();
  // En web, si la pantalla es baja se achican juntas la postal y los pasos
  const [altoBloque, setAltoBloque] = useState(560);
  const bloque = useEscalaEscena(altoBloque, { extra: 46, minimo: 0.7 });
  const [correo, setCorreo] = useState('');
  const [aviso, setAviso] = useState('');
  const [errorCorreo, setErrorCorreo] = useState('');

  function enviar() {
    if (!CORREO_VALIDO.test(correo.trim())) {
      setErrorCorreo('Escribe un correo válido');
      setAviso('');
      return;
    }
    setErrorCorreo('');
    setAviso('La recuperación de contraseña todavía no está disponible en esta versión de RunaGo.');
  }

  const formulario = (
    <View>
      <Text style={styles.para}>PARA:</Text>
      <View style={[styles.campo, errorCorreo ? styles.campoError : null]}>
        <Icono nombre="mail" tamano={18} color={TURQUESA} />
        <TextInput
          value={correo}
          onChangeText={(v) => {
            setCorreo(v);
            setErrorCorreo('');
          }}
          placeholder="tu_nombre@circuito.pe"
          placeholderTextColor="#9A8893"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          onSubmitEditing={enviar}
          accessibilityLabel="Correo electrónico"
          style={[
            styles.entrada,
            !esMovil && styles.entradaWeb,
            { outlineStyle: 'none' } as object,
          ]}
        />
      </View>
      {errorCorreo ? <Text style={styles.error}>{errorCorreo}</Text> : null}
      <Text style={styles.vence}>El enlace vence en 15 minutos.</Text>
      <View style={styles.linea} />
      {aviso ? <Alerta tipo="aviso" mensaje={aviso} /> : null}
      <Button
        titulo="Enviar enlace →"
        onPress={enviar}
        style={aviso ? styles.conAviso : undefined}
      />
    </View>
  );

  if (esMovil) {
    return (
      <View style={styles.raiz}>
        <Fondo
          tono="recuperar"
          burbujas={[
            { tamano: 40, x: 340, y: 250 },
            { tamano: 24, x: 14, y: 500 },
            { tamano: 34, x: 348, y: 770 },
          ]}
        />
        <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
          <ScrollView
            contentContainerStyle={styles.scrollMovil}
            keyboardShouldPersistTaps="handled"
          >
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
              <Logo tamano={20} />
              <View style={styles.redondoVacio} />
            </View>
            <View style={styles.relleno} />
            <View style={styles.encabezadoMovil}>
              <Titulo texto="Recupera tu" acento="acceso" color="turquesa" tamano={27} />
              <Text style={styles.introMovil}>
                Te mandamos una postal a tu correo con un enlace para crear una nueva contraseña.
              </Text>
            </View>
            <View style={styles.postal}>
              <ImageBackground source={fotos.feria} resizeMode="cover" style={styles.fotoPostal}>
                <View
                  style={[
                    StyleSheet.absoluteFill,
                    fondoCss(
                      'linear-gradient(180deg, rgba(255,255,255,0.3), rgba(0,0,0,0) 40%, rgba(30,40,40,0.45))',
                    ),
                  ]}
                />
                <Text style={styles.saludo}>Saludos desde Barranco</Text>
              </ImageBackground>
              <View style={styles.cuerpoPostal}>
                <Matasellos style={styles.matasellosMovil} />
                {formulario}
              </View>
              <View pointerEvents="none" style={styles.bordePunteado} />
            </View>
            <Pasos />
            <View style={styles.rellenoChico} />
            <View style={styles.zonaAyuda}>
              <Ayuda />
            </View>
            <View style={styles.rellenoChico} />
            <Text style={styles.volver} onPress={volver}>
              ← Volver a iniciar sesión
            </Text>
          </ScrollView>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.raiz}>
      <Fondo
        tono="recuperar"
        burbujas={[
          { tamano: 90, x: 1340, y: 60 },
          { tamano: 40, x: 60, y: 300 },
          { tamano: 30, x: 40, y: 820 },
          { tamano: 50, x: 1370, y: 820 },
        ]}
      />
      <BurbujaFoto
        foto={fotos.jazz}
        tamano={136}
        tinte="menta"
        style={{ left: 70, top: 330, zIndex: 1 }}
      />
      <BurbujaFoto
        foto={fotos.caminata}
        tamano={90}
        tinte="menta"
        style={{ left: 150, top: 560, zIndex: 1 }}
      />
      <BurbujaFoto
        foto={fotos.cafe}
        tamano={122}
        tinte="menta"
        style={{ right: 66, top: 300, zIndex: 1 }}
      />
      <BurbujaFoto
        foto={fotos.arte}
        tamano={98}
        tinte="menta"
        style={{ right: 130, top: 560, zIndex: 1 }}
      />
      <ScrollView contentContainerStyle={styles.scrollWeb} keyboardShouldPersistTaps="handled">
        <View onLayout={bloque.medirContenido}>
          <View style={styles.cabeceraWeb}>
            <Pressable
              onPress={volver}
              accessibilityRole="button"
              style={[styles.pastilla, vidrio]}
            >
              <Brillo />
              <Text style={styles.textoPastilla}>← Volver a iniciar sesión</Text>
            </Pressable>
            <View style={styles.logoCentro}>
              <Logo tamano={24} />
            </View>
          </View>
          <View style={styles.encabezadoWeb}>
            <Titulo
              texto="Recupera tu"
              acento="acceso"
              color="turquesa"
              tamano={52}
              style={styles.centrado}
            />
            <Text style={styles.introWeb}>
              Te mandamos una postal a tu correo con un enlace para crear una nueva contraseña.
            </Text>
          </View>
          <BloqueEscalado escala={bloque.escala} onMedirAlto={setAltoBloque}>
            <View
              style={[
                styles.postalWeb,
                fondoCss(
                  'repeating-linear-gradient(135deg, rgba(63,191,174,0.55) 0 14px, #FFFDF8 14px 22px, rgba(242,169,142,0.55) 22px 36px, #FFFDF8 36px 44px)',
                ),
              ]}
            >
              <View style={styles.interiorWeb}>
                <ImageBackground
                  source={fotos.postal}
                  resizeMode="cover"
                  style={styles.fotoWeb}
                  imageStyle={styles.radioFoto}
                >
                  <View
                    style={[
                      StyleSheet.absoluteFill,
                      styles.radioFoto,
                      fondoCss(
                        'linear-gradient(180deg, rgba(255,255,255,0.25), rgba(0,0,0,0) 45%, rgba(30,40,40,0.5))',
                      ),
                    ]}
                  />
                  <Text style={styles.saludoWeb}>Saludos desde Barranco</Text>
                </ImageBackground>
                <View style={styles.ladoWeb}>
                  <View style={[styles.estampilla, vertical('#C8F1EA', '#3FBFAE')]}>
                    <Icono nombre="send" tamano={30} color="#FFFFFF" grosor={2} />
                  </View>
                  <Matasellos style={styles.matasellosWeb} />
                  <View style={styles.espacioSello} />
                  {formulario}
                </View>
              </View>
            </View>
            <View style={styles.pieWeb}>
              <Pasos grande />
              <View style={styles.flex}>
                <Ayuda />
              </View>
            </View>
          </BloqueEscalado>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Recorta los adornos que quedan fuera de la pantalla (si no, la página entera hace scroll)
  raiz: { flex: 1, overflow: 'hidden' },
  flex: { flex: 1, minWidth: 0 },
  centrado: { textAlign: 'center' },
  scrollMovil: { flexGrow: 1, paddingBottom: 18 },
  cabeceraMovil: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 18,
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
  relleno: { flexGrow: 1, minHeight: 12 },
  rellenoChico: { flexGrow: 0.8, minHeight: 12 },
  encabezadoMovil: { paddingHorizontal: 24 },
  introMovil: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    lineHeight: 18,
    color: '#7A6874',
    marginTop: 6,
    marginBottom: 18,
  },
  postal: {
    marginHorizontal: 34,
    borderRadius: 18,
    backgroundColor: '#FFFDF8',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    boxShadow: '0px 18px 36px rgba(60,140,130,0.22)',
  },
  bordePunteado: {
    position: 'absolute',
    left: 8,
    right: 8,
    top: 8,
    bottom: 8,
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(42,168,152,0.25)',
  },
  fotoPostal: { height: 118, justifyContent: 'flex-end' },
  saludo: {
    fontFamily: fonts.extrabold,
    fontSize: 14,
    color: '#FFFFFF',
    marginLeft: 16,
    marginBottom: 12,
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 2 },
  },
  cuerpoPostal: { paddingTop: 14, paddingHorizontal: 16, paddingBottom: 16 },
  matasellos: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2.5,
    borderColor: 'rgba(42,168,152,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.85)',
    transform: [{ rotate: '-14deg' }],
    zIndex: 2,
  },
  textoMatasellos: {
    fontFamily: fonts.extrabold,
    fontSize: 7,
    lineHeight: 9,
    color: TURQUESA,
    textAlign: 'center',
  },
  matasellosMovil: { position: 'absolute', right: 14, top: -30 },
  para: { fontFamily: fonts.extrabold, fontSize: 11, letterSpacing: 1.5, color: TURQUESA },
  campo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 9,
    paddingBottom: 7,
    paddingHorizontal: 2,
    borderBottomWidth: 2.5,
    borderColor: '#3FBFAE',
  },
  campoError: { borderColor: '#D9483F' },
  entrada: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: '#3A2E39',
    padding: 0,
  },
  entradaWeb: { fontSize: 14 },
  error: { fontFamily: fonts.bold, fontSize: 11.5, color: '#C23A33', marginTop: 4 },
  vence: { fontFamily: fonts.semibold, fontSize: 10.5, color: '#7A6874', marginTop: 6 },
  linea: { height: 1.5, backgroundColor: 'rgba(42,168,152,0.18)', marginTop: 10, marginBottom: 12 },
  conAviso: { marginTop: 10 },
  pasos: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-start',
    marginTop: 26,
  },
  filaPaso: { flexDirection: 'row', alignItems: 'flex-start' },
  puntos: { borderTopWidth: 2.5, borderStyle: 'dotted', borderColor: '#B9DCD6' },
  paso: { alignItems: 'center', gap: 7 },
  tilePaso: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    boxShadow: '0px 6px 12px rgba(60,140,130,0.14), inset 0px -4px 8px rgba(0,0,0,0.05)',
  },
  tileActivo: {
    boxShadow: '0px 8px 16px rgba(42,168,152,0.35), inset 0px -4px 8px rgba(0,0,0,0.06)',
  },
  textoPaso: { fontFamily: fonts.extrabold, color: '#A495A0' },
  textoPasoActivo: { color: '#1F8F81' },
  zonaAyuda: { paddingHorizontal: 24 },
  ayuda: { borderRadius: 22, paddingVertical: 14, paddingHorizontal: 16, gap: 8 },
  tituloAyuda: { fontFamily: fonts.extrabold, fontSize: 13, color: '#3A2E39' },
  filaAyuda: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tic: {
    width: 28,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  textoAyuda: { flex: 1, fontFamily: fonts.semibold, fontSize: 11.5, color: '#7A6874' },
  volver: { fontFamily: fonts.extrabold, fontSize: 13, color: '#4E8A2A', textAlign: 'center' },
  scrollWeb: { flexGrow: 1, paddingBottom: 46 },
  cabeceraWeb: {
    flexDirection: 'row',
    alignItems: 'center',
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
  encabezadoWeb: { alignItems: 'center', marginTop: 22 },
  introWeb: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    color: '#7A6874',
    marginTop: 12,
    marginBottom: 38,
  },
  postalWeb: {
    width: 900,
    alignSelf: 'center',
    borderRadius: 24,
    padding: 9,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    boxShadow: '0px 26px 50px rgba(60,140,130,0.22)',
    zIndex: 2,
  },
  interiorWeb: { flexDirection: 'row', borderRadius: 16, backgroundColor: '#FFFDF8' },
  fotoWeb: {
    width: 420,
    margin: 7,
    minHeight: 380,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    borderRadius: 16,
  },
  radioFoto: { borderRadius: 16 },
  saludoWeb: {
    fontFamily: fonts.extrabold,
    fontSize: 22,
    color: '#FFFFFF',
    marginLeft: 22,
    marginBottom: 18,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowRadius: 8,
    textShadowOffset: { width: 0, height: 2 },
  },
  ladoWeb: {
    flex: 1,
    marginVertical: 21,
    paddingTop: 34,
    paddingRight: 40,
    paddingBottom: 30,
    paddingLeft: 36,
    borderLeftWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(42,168,152,0.25)',
  },
  estampilla: {
    position: 'absolute',
    right: 26,
    top: -6,
    width: 58,
    height: 72,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 6,
    borderColor: '#FFFFFF',
    transform: [{ rotate: '4deg' }],
    boxShadow: '0px 4px 6px rgba(60,140,130,0.2)',
  },
  matasellosWeb: {
    position: 'absolute',
    right: 76,
    top: 30,
    width: 74,
    height: 74,
    borderRadius: 37,
  },
  espacioSello: { height: 70 },
  pieWeb: {
    width: 900,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 36,
    marginTop: 40,
  },
});
