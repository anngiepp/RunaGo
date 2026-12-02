import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Alerta,
  AvatarManzana,
  Brillo,
  Button,
  Checkbox,
  Fondo,
  Icono,
  Input,
  Logo,
  Segmentado,
  Titulo,
} from '@/components';
import { BotonGoogle, SeparadorO, googleDisponible } from '@/components/BotonGoogle';
import { BurbujaFoto, fotos } from '@/components/EscenaBienvenida';
import { BloqueEscalado, EscenaEscalada } from '@/components/EscenaEscalada';
import { useEscalaEscena } from '@/hooks/useEscalaEscena';
import { BurbujaSuelta } from '@/components/Fondo';
import { useAuth } from '@/context/AuthContext';
import { useEsMovil } from '@/hooks/useEsMovil';
import { ApiError } from '@/lib/api';
import { volver } from '@/lib/navegacion';
import { enviarCodigo, type DatosRegistro } from '@/services/auth';
import { fondoCss, fonts, vertical, vidrio, type NombreIcono } from '@/theme';
import { useVentana } from '@/hooks/useVentana';

const CORAL = '#EC7560';
const MINIMO = 8;
const CORREO_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const USUARIO_VALIDO = /^@?[a-zA-Z0-9._]{3,20}$/;
const CELULAR_VALIDO = /^(\+?51)?9\d{8}$/;

type Rol = DatosRegistro['rol'];
type Medio = 'correo' | 'celular';
type Campo = 'nombre' | 'usuario' | 'correo' | 'telefono' | 'codigo' | 'contrasena';
type Errores = Partial<Record<Campo, string>>;

const soloDigitos = (texto: string) => texto.replace(/[\s-]/g, '');

function validar(
  datos: { nombre: string; usuario: string; correo: string; telefono: string; codigo: string },
  medio: Medio,
  contrasena: string,
): Errores {
  return {
    nombre: datos.nombre.trim().length < 2 ? 'Escribe tu nombre (mínimo 2 letras)' : undefined,
    usuario: USUARIO_VALIDO.test(datos.usuario.trim())
      ? undefined
      : 'De 3 a 20 letras, números, punto o guion bajo',
    correo:
      medio === 'correo' && !CORREO_VALIDO.test(datos.correo.trim())
        ? 'Escribe un correo válido'
        : undefined,
    telefono:
      medio === 'celular' && !CELULAR_VALIDO.test(soloDigitos(datos.telefono))
        ? 'Celular de 9 dígitos que empiece con 9'
        : undefined,
    codigo:
      medio === 'celular' && !/^\d{6}$/.test(datos.codigo.trim())
        ? 'Escribe el código de 6 números'
        : undefined,
    contrasena: contrasena.length < MINIMO ? 'falta' : undefined,
  };
}

// Alto del título y la frase de arriba del lienzo (web)
const ALTO_TITULO = 130;

export default function RegistroScreen() {
  // Si la pantalla es baja, se achica el carnet (celular) o el lienzo con burbujas y formulario (web)
  const { width } = useVentana();
  const [altoCarnet, setAltoCarnet] = useState(190);
  const carnet = useEscalaEscena(altoCarnet, { extra: 24, minimo: 0.35 });
  // En web el título y el lienzo se escalan juntos: crecen en pantallas grandes y se achican en las bajas
  // El lienzo mide al menos 700; si el formulario crece (con celular y código), crece con él
  const [altoTarjeta, setAltoTarjeta] = useState(600);
  const altoLienzo = Math.max(700, altoTarjeta + 20);
  const lienzo = useEscalaEscena(ALTO_TITULO + altoLienzo, {
    extra: 44,
    minimo: 0.6,
    maximo: 1.25,
  });
  const escalaLienzo = Math.min(lienzo.escala, (width - 24) / 1440);
  const esMovil = useEsMovil();
  const params = useLocalSearchParams<{ rol?: string }>();
  const { registrar, iniciarSesionGoogle } = useAuth();
  const [rol, setRol] = useState<Rol>(params.rol === 'ORGANIZADOR' ? 'ORGANIZADOR' : 'EXPLORADOR');
  const [medio, setMedio] = useState<Medio>('correo');
  const [nombre, setNombre] = useState('');
  const [usuario, setUsuario] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  const [codigo, setCodigo] = useState('');
  // Código que devuelve la API mientras el SMS sea simulado
  const [codigoPrueba, setCodigoPrueba] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [conGoogle, setConGoogle] = useState(false);
  const [contrasena, setContrasena] = useState('');
  const [errores, setErrores] = useState<Errores>({});
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const [correoRepetido, setCorreoRepetido] = useState(false);
  const [acepta, setAcepta] = useState(false);
  const [faltaAceptar, setFaltaAceptar] = useState(false);

  function cambiar(campo: Campo, valor: string, setter: (v: string) => void) {
    setter(valor);
    setErrores((actuales) => ({ ...actuales, [campo]: undefined }));
    if (campo === 'correo') setCorreoRepetido(false);
  }

  async function pedirCodigo() {
    if (!CELULAR_VALIDO.test(soloDigitos(telefono))) {
      setErrores((e) => ({ ...e, telefono: 'Celular de 9 dígitos que empiece con 9' }));
      return;
    }
    setEnviando(true);
    setError('');
    try {
      const respuesta = await enviarCodigo(soloDigitos(telefono));
      setCodigoPrueba(respuesta.codigoDePrueba);
    } catch (e) {
      setErrores((actuales) => ({
        ...actuales,
        telefono: e instanceof Error ? e.message : 'No pudimos enviar el código',
      }));
    }
    setEnviando(false);
  }

  async function entrarConGoogle(idToken: string) {
    setConGoogle(true);
    setError('');
    try {
      await iniciarSesionGoogle(idToken, rol);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos entrar con Google');
      setConGoogle(false);
    }
  }

  async function crearCuenta() {
    const nuevos = validar({ nombre, usuario, correo, telefono, codigo }, medio, contrasena);
    setErrores(nuevos);
    setError('');
    setFaltaAceptar(!acepta);
    if (Object.values(nuevos).some(Boolean) || !acepta) return;

    setCargando(true);
    try {
      await registrar({
        nombre: nombre.trim(),
        usuario: usuario.trim(),
        ...(medio === 'correo'
          ? { correo: correo.trim() }
          : { telefono: soloDigitos(telefono), codigo: codigo.trim() }),
        contrasena,
        rol,
      });
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        // El mensaje de la API dice qué se repite: usuario, correo o celular
        const campo: Campo = e.message.includes('usuario')
          ? 'usuario'
          : e.message.includes('celular')
            ? 'telefono'
            : 'correo';
        setErrores({ [campo]: e.message });
        setCorreoRepetido(campo === 'correo');
      } else if (e instanceof ApiError && e.status === 400 && e.message.includes('código')) {
        setErrores({ codigo: e.message });
      } else if (e instanceof ApiError && e.detalles.length > 0) {
        const porCampo: Errores = {};
        for (const detalle of e.detalles) {
          porCampo[detalle.campo as Campo] = detalle.mensaje;
        }
        setErrores(porCampo);
        if (porCampo.contrasena) setError(porCampo.contrasena);
      } else {
        setError(e instanceof Error ? e.message : 'Ocurrió un error inesperado');
      }
      setCargando(false);
    }
  }

  const faltan = MINIMO - contrasena.length;
  const contrasenaOk = faltan <= 0;
  const requisito =
    contrasenaOk || contrasena.length === 0
      ? 'Mínimo 8 caracteres'
      : `Mínimo 8 caracteres · te ${faltan === 1 ? 'falta 1' : `faltan ${faltan}`}`;
  const colorRequisito = contrasenaOk ? '#4E8A2A' : errores.contrasena ? '#C23A33' : '#9A8893';

  const formulario = (
    <View style={styles.formulario}>
      <View>
        <Segmentado
          opciones={[
            { valor: 'EXPLORADOR' as Rol, etiqueta: 'Explorador', icono: 'compass' },
            { valor: 'ORGANIZADOR' as Rol, etiqueta: 'Organizador', icono: 'mega' },
          ]}
          valor={rol}
          onCambiar={setRol}
        />
        <Text style={styles.nota}>Podrás publicar eventos con la membresía de organizador.</Text>
      </View>
      <View style={styles.filaCampos}>
        <View style={styles.flex}>
          <Input
            etiqueta="Nombre o apodo"
            etiquetaNormal
            icono="user"
            colorIcono={CORAL}
            placeholder="Ej: Mica Rojas"
            value={nombre}
            onChangeText={(v) => cambiar('nombre', v, setNombre)}
            autoComplete="name"
            error={errores.nombre}
          />
        </View>
        <View style={styles.flex}>
          <Input
            etiqueta="Usuario"
            etiquetaNormal
            icono="at"
            colorIcono={CORAL}
            placeholder="mica_enruta"
            value={usuario}
            onChangeText={(v) => cambiar('usuario', v, setUsuario)}
            autoCapitalize="none"
            autoComplete="username"
            error={errores.usuario}
          />
        </View>
      </View>
      <View style={styles.medios}>
        {(['correo', 'celular'] as const).map((m) => (
          <Pressable
            key={m}
            onPress={() => {
              setMedio(m);
              setErrores({});
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: medio === m }}
            style={[styles.medio, medio === m && styles.medioActivo]}
          >
            <Icono nombre={m === 'correo' ? 'mail' : 'smartphone'} tamano={14} color={CORAL} />
            <Text style={[styles.textoMedio, medio === m && styles.textoMedioActivo]}>
              {m === 'correo' ? 'Con correo' : 'Con celular'}
            </Text>
          </Pressable>
        ))}
      </View>
      {medio === 'correo' ? (
        <View>
          <Input
            etiqueta="Correo electrónico"
            etiquetaNormal
            icono="mail"
            colorIcono={CORAL}
            placeholder="tu_nombre@circuito.pe"
            value={correo}
            onChangeText={(v) => cambiar('correo', v, setCorreo)}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            error={errores.correo}
          />
          {correoRepetido ? (
            <Text
              style={[styles.enlace, styles.enlaceCorreo]}
              onPress={() => router.replace('/login')}
            >
              Iniciar sesión con este correo →
            </Text>
          ) : null}
        </View>
      ) : (
        <View style={styles.formulario}>
          <View style={styles.filaCampos}>
            <View style={styles.flex}>
              <Input
                etiqueta="Celular"
                etiquetaNormal
                icono="smartphone"
                colorIcono={CORAL}
                placeholder="987 654 321"
                value={telefono}
                onChangeText={(v) => cambiar('telefono', v, setTelefono)}
                keyboardType="phone-pad"
                autoComplete="tel"
                error={errores.telefono}
              />
            </View>
            <View style={styles.botonCodigo}>
              <Button
                titulo={codigoPrueba ? 'Reenviar' : 'Enviar código'}
                variante="secundario"
                cargando={enviando}
                onPress={pedirCodigo}
              />
            </View>
          </View>
          {codigoPrueba ? (
            <>
              <Input
                etiqueta="Código de 6 números"
                etiquetaNormal
                icono="lock"
                colorIcono={CORAL}
                placeholder="000000"
                value={codigo}
                onChangeText={(v) => cambiar('codigo', v, setCodigo)}
                keyboardType="number-pad"
                maxLength={6}
                error={errores.codigo}
              />
              <Text style={styles.nota}>
                Modo prueba (no se envía un SMS real): tu código es {codigoPrueba}
              </Text>
            </>
          ) : null}
        </View>
      )}
      <View>
        <Input
          etiqueta="Contraseña"
          etiquetaNormal
          icono="lock"
          colorIcono={CORAL}
          placeholder="••••••••"
          contrasena
          value={contrasena}
          onChangeText={(v) => cambiar('contrasena', v, setContrasena)}
          autoComplete="new-password"
          invalido={Boolean(errores.contrasena)}
          onSubmitEditing={crearCuenta}
          returnKeyType="go"
        />
        <View style={styles.requisito}>
          <Icono
            nombre={errores.contrasena && !contrasenaOk ? 'x' : 'check'}
            tamano={13}
            color={colorRequisito}
            grosor={3}
          />
          <Text style={[styles.textoRequisito, { color: colorRequisito }]}>{requisito}</Text>
        </View>
      </View>
      <View>
        <Checkbox
          etiqueta="Acepto los Términos y el Manifiesto comunitario de RunaGo"
          marcado={acepta}
          error={faltaAceptar}
          onCambiar={(v) => {
            setAcepta(v);
            setFaltaAceptar(false);
          }}
        />
        {faltaAceptar ? (
          <Text style={styles.errorAceptar}>Acepta los Términos para crear tu cuenta</Text>
        ) : null}
      </View>
      {error ? <Alerta mensaje={error} /> : null}
      <Button titulo="Crear cuenta →" tamano="lg" cargando={cargando} onPress={crearCuenta} />
      {googleDisponible ? (
        <>
          <SeparadorO />
          <BotonGoogle onToken={entrarConGoogle} cargando={conGoogle} />
        </>
      ) : null}
      <Text style={styles.textoPie}>
        ¿Ya tienes cuenta?{' '}
        <Text style={styles.enlace} onPress={() => router.replace('/login')}>
          Iniciar sesión →
        </Text>
      </Text>
    </View>
  );

  if (esMovil) {
    const minis: { icono: NombreIcono; degradado: [string, string] }[] = [
      { icono: 'jazz', degradado: ['#E6F3FC', '#8FC6EA'] },
      { icono: 'ferias', degradado: ['#FFF4D6', '#F2CC6B'] },
      { icono: 'arte', degradado: ['#FDE6EE', '#EE9FBD'] },
    ];
    return (
      <View style={styles.raiz}>
        <Fondo
          tono="registro"
          burbujas={[
            { tamano: 50, x: 340, y: 620 },
            { tamano: 28, x: -10, y: 780 },
            { tamano: 40, x: 350, y: 980 },
          ]}
        />
        <View
          style={[
            styles.resplandor,
            fondoCss('radial-gradient(circle, rgba(255,200,170,0.7), rgba(255,200,170,0) 70%)'),
          ]}
        />
        <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
          <ScrollView
            contentContainerStyle={styles.scrollMovil}
            keyboardShouldPersistTaps="handled"
          >
            <View onLayout={carnet.medirContenido}>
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
              <BloqueEscalado escala={carnet.escala} onMedirAlto={setAltoCarnet}>
                <View style={styles.zonaCarnet}>
                  <View
                    style={[
                      styles.carnet,
                      vidrio,
                      fondoCss(
                        'linear-gradient(135deg, rgba(255,255,255,0.95), rgba(255,236,226,0.9))',
                      ),
                    ]}
                  >
                    <View
                      style={[
                        styles.brilloCarnet,
                        fondoCss(
                          'linear-gradient(180deg, rgba(255,255,255,0.7), rgba(255,255,255,0))',
                        ),
                      ]}
                    />
                    <View style={styles.filaCarnet}>
                      <Text style={styles.marcaCarnet}>CARNET RUNAGO</Text>
                      <View
                        style={[
                          styles.punto,
                          fondoCss(
                            'radial-gradient(circle at 35% 30%, #FFFFFF, #A6E66A 45%, #4F9E22)',
                          ),
                        ]}
                      />
                    </View>
                    <View style={styles.cuerpoCarnet}>
                      <AvatarManzana tamano={62} />
                      <View style={styles.flex}>
                        <Text style={styles.nombreCarnet} numberOfLines={1}>
                          {nombre.trim() || 'Tu nombre aquí'}
                        </Text>
                        <Text style={styles.rolCarnet}>
                          {rol === 'ORGANIZADOR' ? 'Organizador' : 'Explorador'} · Lima
                        </Text>
                        <View style={styles.minis}>
                          {minis.map((m) => (
                            <View
                              key={m.icono}
                              style={[styles.mini, vertical(m.degradado[0], m.degradado[1])]}
                            >
                              <Brillo />
                              <Icono nombre={m.icono} tamano={16} color="#2F2A3A" />
                            </View>
                          ))}
                          <View style={[styles.mini, styles.miniVacia]}>
                            <Text style={styles.mas}>+</Text>
                          </View>
                        </View>
                      </View>
                    </View>
                    <View style={[styles.filaCarnet, styles.pieCarnet]}>
                      <Text style={styles.textoCarnet}>N.º ----</Text>
                      <Text style={styles.textoCarnet}>Se completa al crear tu cuenta</Text>
                    </View>
                  </View>
                  <BurbujaSuelta tamano={40} style={{ right: 6, top: -6, zIndex: 3 }} />
                  <BurbujaSuelta tamano={20} style={{ left: 6, top: 150, zIndex: 3 }} />
                </View>
              </BloqueEscalado>
              <View style={styles.cuerpoMovil}>
                <Titulo texto="Crea tu cuenta" acento="gratis" color="coral" tamano={27} />
                <Text style={styles.introMovil}>
                  Guarda planes, arma tu ruta y descubre la movida de todo el Perú.
                </Text>
                {formulario}
              </View>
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
    { icono: 'jazz', degradado: ['#E6F3FC', '#8FC6EA'], x: 360, y: 60, giro: -8 },
    { icono: 'arte', degradado: ['#FDE6EE', '#EE9FBD'], x: 60, y: 330, giro: 8 },
    { icono: 'ferias', degradado: ['#FFF4D6', '#F2CC6B'], x: 1010, y: 200, giro: 10 },
    { icono: 'deporte', degradado: ['#E3F7F1', '#7FCFB8'], x: 1290, y: 300, giro: -8 },
  ];

  return (
    <View style={styles.raiz}>
      <Fondo
        tono="registro"
        burbujas={[
          { tamano: 90, x: 1360, y: 20 },
          { tamano: 40, x: 20, y: 860 },
        ]}
      />
      {[
        { x: 120, y: 150, t: 16 },
        { x: 640, y: 120, t: 14 },
        { x: 560, y: 700, t: 20 },
        { x: 80, y: 760, t: 14 },
        { x: 1330, y: 860, t: 12 },
      ].map((d, i) => (
        <Text key={i} style={[styles.destello, { left: d.x, top: d.y, fontSize: d.t }]}>
          ✦
        </Text>
      ))}
      <ScrollView contentContainerStyle={styles.scrollWeb} keyboardShouldPersistTaps="handled">
        <View onLayout={lienzo.medirResto}>
          <View style={styles.cabeceraWeb}>
            <Pressable
              onPress={volver}
              accessibilityRole="button"
              style={[styles.pastilla, vidrio]}
            >
              <Brillo />
              <Text style={styles.textoPastilla}>← Volver a explorar</Text>
            </Pressable>
            <View style={styles.logoCentro}>
              <Logo />
            </View>
          </View>
        </View>
        <EscenaEscalada
          escala={escalaLienzo}
          ancho={1440}
          alto={ALTO_TITULO + altoLienzo}
          style={styles.lienzoEscalado}
        >
          <View style={styles.centro}>
            <Titulo
              texto="Crea tu cuenta"
              acento="gratis"
              color="coral"
              tamano={54}
              style={styles.tituloWeb}
            />
            <Text style={styles.introWeb}>
              Guarda planes, arma tu ruta y descubre la movida de todo el Perú.
            </Text>
          </View>
          <View style={[styles.lienzo, { height: altoLienzo }]}>
            <BurbujaFoto
              foto={fotos.mercado}
              tamano={180}
              relleno={8}
              tinte="menta"
              style={{ left: 150, top: 40 }}
            />
            <BurbujaFoto
              foto={fotos.jazz}
              tamano={130}
              relleno={8}
              tinte="menta"
              style={{ left: 250, top: 330 }}
            />
            <BurbujaFoto
              foto={fotos.caminata}
              tamano={110}
              relleno={8}
              tinte="menta"
              style={{ left: 110, top: 520 }}
            />
            <BurbujaFoto
              foto={fotos.arte}
              tamano={170}
              relleno={8}
              tinte="menta"
              style={{ left: 1110, top: 60 }}
            />
            <BurbujaFoto
              foto={fotos.cafe}
              tamano={130}
              relleno={8}
              tinte="menta"
              style={{ left: 1040, top: 360 }}
            />
            <BurbujaFoto
              foto={fotos.feria}
              tamano={110}
              relleno={8}
              tinte="menta"
              style={{ left: 1210, top: 540 }}
            />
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
            {[
              { t: 46, x: 390, y: 500 },
              { t: 28, x: 1000, y: 560 },
              { t: 36, x: 80, y: 220 },
              { t: 22, x: 1320, y: 200 },
            ].map((b, i) => (
              <BurbujaSuelta key={i} tamano={b.t} style={{ left: b.x, top: b.y, zIndex: 3 }} />
            ))}
            <View
              style={[styles.tarjetaWeb, vidrio]}
              onLayout={(e) => setAltoTarjeta(e.nativeEvent.layout.height)}
            >
              <Text style={styles.tusDatos}>Tus datos</Text>
              {formulario}
            </View>
          </View>
        </EscenaEscalada>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Recorta los adornos que quedan fuera de la pantalla (si no, la página entera hace scroll)
  raiz: { flex: 1, overflow: 'hidden' },
  flex: { flex: 1, minWidth: 0 },
  formulario: { gap: 12 },
  filaCampos: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  botonCodigo: { paddingBottom: 1 },
  medios: { flexDirection: 'row', gap: 8 },
  medio: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: 'rgba(236,117,96,0.25)',
  },
  medioActivo: { backgroundColor: 'rgba(236,117,96,0.12)', borderColor: CORAL },
  textoMedio: { fontFamily: fonts.bold, fontSize: 12.5, color: '#7A6874' },
  textoMedioActivo: { color: '#C2523E' },
  nota: {
    fontFamily: fonts.semibold,
    fontSize: 11.5,
    color: '#7A6874',
    marginTop: 6,
    marginHorizontal: 8,
  },
  enlace: { fontFamily: fonts.extrabold, color: '#4E8A2A' },
  enlaceCorreo: { fontSize: 12.5, marginTop: 6, marginLeft: 6 },
  requisito: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8, marginLeft: 6 },
  textoRequisito: { fontFamily: fonts.extrabold, fontSize: 12.5 },
  errorAceptar: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: '#C23A33',
    marginTop: 4,
    marginLeft: 28,
  },
  textoPie: { fontFamily: fonts.semibold, fontSize: 13, color: '#7A6874', textAlign: 'center' },
  resplandor: {
    position: 'absolute',
    right: -80,
    top: -60,
    width: 320,
    height: 320,
    borderRadius: 160,
  },
  scrollMovil: { paddingBottom: 24 },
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
  zonaCarnet: { paddingHorizontal: 30, paddingTop: 12 },
  carnet: {
    borderRadius: 22,
    paddingVertical: 12,
    paddingHorizontal: 14,
    overflow: 'hidden',
    transform: [{ rotate: '-2deg' }],
  },
  brilloCarnet: { position: 'absolute', left: 0, right: 0, top: 0, height: '46%' },
  filaCarnet: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  marcaCarnet: {
    fontFamily: fonts.extrabold,
    fontSize: 10.5,
    letterSpacing: 1.5,
    color: '#D9604E',
  },
  punto: { width: 10, height: 10, borderRadius: 5 },
  cuerpoCarnet: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 10 },
  nombreCarnet: { fontFamily: fonts.extrabold, fontSize: 17, color: '#3A2E39' },
  rolCarnet: { fontFamily: fonts.semibold, fontSize: 12, color: '#7A6874' },
  minis: { flexDirection: 'row', gap: 6, marginTop: 8 },
  mini: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    boxShadow: '0px 4px 8px rgba(0,0,0,0.08)',
  },
  miniVacia: {
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderStyle: 'dashed',
    borderColor: '#E6C9C0',
    boxShadow: 'none',
  },
  mas: { fontFamily: fonts.extrabold, fontSize: 16, color: '#C9A59A' },
  pieCarnet: { marginTop: 10 },
  textoCarnet: { fontFamily: fonts.semibold, fontSize: 10.5, color: '#9A8893' },
  cuerpoMovil: { paddingHorizontal: 20, paddingTop: 16 },
  introMovil: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    lineHeight: 18,
    color: '#7A6874',
    marginTop: 6,
    marginBottom: 12,
  },
  destello: {
    position: 'absolute',
    color: '#FFFFFF',
    textShadowColor: '#C9F5EC',
    textShadowRadius: 10,
  },
  scrollWeb: { flexGrow: 1, paddingBottom: 24 },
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
  centro: { alignItems: 'center', height: ALTO_TITULO },
  tituloWeb: { letterSpacing: -1.5, textAlign: 'center' },
  introWeb: { fontFamily: fonts.semibold, fontSize: 16, color: '#7A6874', marginTop: 8 },
  lienzo: { width: 1440, height: 700 },
  lienzoEscalado: { alignSelf: 'center' },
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
  tarjetaWeb: {
    position: 'absolute',
    left: 470,
    top: 0,
    width: 500,
    borderRadius: 34,
    paddingVertical: 34,
    paddingHorizontal: 32,
    zIndex: 5,
  },
  tusDatos: { fontFamily: fonts.extrabold, fontSize: 20, color: '#3A2E39', marginBottom: 14 },
});
