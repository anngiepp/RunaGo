import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type DimensionValue,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Brillo,
  Button,
  Fondo,
  Icono,
  Logo,
  MosaicoCategoria,
  PortadaEvento,
  Titulo,
} from '@/components';
import { EscenaBienvenida, PastillaPlanes, fotos } from '@/components/EscenaBienvenida';
import { Aparecer, Elevable } from '@/components/Animaciones';
import { BurbujaSuelta } from '@/components/Fondo';
import { Bolita } from '@/components/Titulo';
import { useEscalaEscena } from '@/hooks/useEscalaEscena';
import { useEsMovil } from '@/hooks/useEsMovil';
import { estiloDeCategoria } from '@/lib/categorias';
import { fechaCorta, horaCorta, precioReferencial } from '@/lib/formato';
import { construirUrlComoLlegar } from '@/lib/urlComoLlegar';
import { listarEventos } from '@/services/eventos';
import { fondoCss, fonts, layout, vertical, vidrio, type NombreIcono } from '@/theme';
import type { Evento } from '@/types';
import { useVentana } from '@/hooks/useVentana';

const irARegistro = () => router.push('/registro');
const irALogin = () => router.push('/login');
// Lo que no necesita cuenta va a la pantalla de vistazo
const irAVistazo = (params: { q?: string; categoria?: string; evento?: string } = {}) =>
  router.push({ pathname: '/vistazo', params });
const comoLlegar = (e: Evento) =>
  Linking.openURL(construirUrlComoLlegar({ latitud: e.latitud, longitud: e.longitud }));

const pasos: {
  icono: NombreIcono;
  titulo: string;
  corto: string;
  texto: string;
  degradado: [string, string];
}[] = [
  {
    icono: 'ferias',
    titulo: 'Descubre',
    corto: 'planes cerca',
    texto: 'Explora el mapa y filtra por ferias, música, arte o deporte cerca de ti.',
    degradado: ['#FFF4D6', '#F2CC6B'],
  },
  {
    icono: 'heart',
    titulo: 'Guarda',
    corto: 'arma tu plan',
    texto: 'Arma tu lista de favoritos y agrégalos a tu plan de salida.',
    degradado: ['#FDE6EE', '#EE9FBD'],
  },
  {
    icono: 'bus',
    titulo: 'Llega',
    corto: 'en transporte',
    texto: 'Te decimos cómo llegar en transporte público y cuánto tardas.',
    degradado: ['#E6F3FC', '#8FC6EA'],
  },
];

const moods = ['Ferias', 'Jazz', 'Indie', 'Arte urbano', 'Gastronomía', 'Deporte'];
const nombreMood: Record<string, string> = {
  'Arte urbano': 'Arte',
  Gastronomía: 'Comida',
};

function MiniTile({
  icono,
  degradado,
  tamano = 34,
}: {
  icono: NombreIcono;
  degradado: [string, string];
  tamano?: number;
}) {
  return (
    <View
      style={[
        styles.miniTile,
        { width: tamano, height: tamano, borderRadius: tamano * 0.38 },
        vertical(degradado[0], degradado[1]),
      ]}
    >
      <Brillo />
      <Icono nombre={icono} tamano={tamano * 0.56} color="#2F2A3A" />
    </View>
  );
}

function usePlanes() {
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [ahora] = useState(() => Date.now());
  useEffect(() => {
    listarEventos({})
      .then((p) => setEventos(p.eventos))
      .catch(() => setEventos([]));
  }, []);
  // El plan que empieza más pronto (de los que todavía no empezaron)
  const proximo = eventos
    .filter((e) => new Date(e.fechaInicio).getTime() >= ahora)
    .sort((a, b) => a.fechaInicio.localeCompare(b.fechaInicio))[0];
  return {
    eventos,
    proximo,
    texto: proximo
      ? `Próximo: ${proximo.titulo} · ${fechaCorta(proximo.fechaInicio).split(' ')[0]} ${horaCorta(proximo.fechaInicio)}`
      : 'Planes nuevos cada semana',
  };
}

export default function BienvenidaScreen() {
  const esMovil = useEsMovil();
  return esMovil ? <BienvenidaMovil /> : <BienvenidaWeb />;
}

function BienvenidaMovil() {
  const { width } = useVentana();
  const { texto, proximo } = usePlanes();
  // Se achica con el ancho y, si la pantalla es baja, también con el alto
  const escena = useEscalaEscena(430, {
    maximo: Math.min(1, width / 390) * 0.9,
    minimo: 0.6,
    extra: 24,
  });
  const escala = escena.escala;

  return (
    <View style={styles.raiz}>
      <Fondo
        tono="bienvenida"
        burbujas={[
          { tamano: 60, x: 330, y: 520 },
          { tamano: 30, x: -10, y: 700 },
          { tamano: 44, x: 350, y: 900 },
        ]}
      />
      <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
        <ScrollView contentContainerStyle={styles.scrollMovil}>
          <View onLayout={escena.medirContenido}>
            <View style={styles.cabeceraMovil}>
              <Logo />
            </View>
            <View style={{ height: 430 * escala, alignItems: 'center' }}>
              <View
                style={{
                  transform: [{ scale: escala }],
                  transformOrigin: 'top',
                  width: 390,
                  height: 430,
                }}
              >
                <EscenaBienvenida alTocarFoto={(categoria) => irAVistazo({ categoria })}>
                  <View style={styles.pastillaMovil}>
                    <PastillaPlanes
                      texto={texto}
                      onPress={
                        proximo ? () => irAVistazo({ evento: String(proximo.id) }) : undefined
                      }
                    />
                  </View>
                </EscenaBienvenida>
              </View>
            </View>
            <View style={styles.cuerpoMovil}>
              <Titulo
                texto="Encuentra qué hacer,"
                acento="cerca de ti."
                color="ambar"
                tamano={28}
                saltoAntes
              />
              <Text style={styles.introMovil}>
                Ferias, tocadas, cafés y rutas, con cómo llegar en transporte público. Suelta el
                celu y sal.
              </Text>
              <View style={styles.pasosMovil}>
                {pasos.map((p) => (
                  <View key={p.titulo} style={[styles.pasoMovil, vidrio]}>
                    <MiniTile icono={p.icono} degradado={p.degradado} />
                    <Text style={styles.tituloPasoMovil}>{p.titulo}</Text>
                    <Text style={styles.cortoPaso}>{p.corto}</Text>
                  </View>
                ))}
              </View>
              <Button titulo="Crear cuenta →" tamano="lg" onPress={irARegistro} />
              <Button
                titulo="Iniciar sesión"
                variante="secundario"
                tamano="lg"
                onPress={irALogin}
              />
              <Text style={styles.enlaceVistazo} onPress={() => irAVistazo()}>
                o echa un vistazo sin cuenta →
              </Text>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function TarjetaImperdible({ evento, indice }: { evento: Evento; indice: number }) {
  const cat = estiloDeCategoria(evento.categoria.nombre);
  const verDetalle = () => irAVistazo({ evento: String(evento.id) });
  return (
    // Sin onPress propio: adentro ya hay botones (corazón y "Ver detalle") y no se anidan
    <Elevable
      inclinacion={[-1.5, 1, -1][indice % 3]}
      contenedor={styles.flex}
      style={[styles.tarjeta, vidrio]}
    >
      {(progreso) => (
        <>
          <View style={styles.fotoTarjeta}>
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                {
                  transform: [
                    { scale: progreso.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) },
                    {
                      rotate: progreso.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0deg', `${indice % 2 ? 2 : -2}deg`],
                      }),
                    },
                  ],
                },
              ]}
            >
              {evento.imagenUrl ? (
                <Image
                  source={{ uri: evento.imagenUrl }}
                  style={StyleSheet.absoluteFill}
                  resizeMode="cover"
                />
              ) : (
                <PortadaEvento
                  imagenUrl={null}
                  categoria={evento.categoria.nombre}
                  style={StyleSheet.absoluteFill}
                />
              )}
            </Animated.View>
            <Text
              style={[
                styles.chipFoto,
                styles.chipArriba,
                { backgroundColor: cat.fondo, color: cat.texto },
              ]}
            >
              {evento.categoria.nombre}
            </Text>
            <Pressable
              onPress={irARegistro}
              accessibilityRole="button"
              accessibilityLabel="Guardar en favoritos (crea tu cuenta)"
              style={[styles.corazon, vidrio]}
            >
              <Brillo redondo />
              <Animated.View
                style={{
                  transform: [
                    {
                      scale: progreso.interpolate({
                        inputRange: [0, 0.5, 1],
                        outputRange: [1, 1.35, 1.15],
                      }),
                    },
                  ],
                }}
              >
                <Icono nombre="heart" tamano={16} color="#D9483F" relleno="#D9483F" />
              </Animated.View>
            </Pressable>
            <Text style={[styles.chipFoto, styles.chipAbajo]}>
              {fechaCorta(evento.fechaInicio)}
            </Text>
          </View>
          <View style={styles.cuerpoTarjeta}>
            <Text style={styles.tituloTarjeta} numberOfLines={1}>
              {evento.titulo}
            </Text>
            <Text style={styles.textoTarjeta} numberOfLines={2}>
              {evento.descripcion}
            </Text>
            <View style={styles.pieTarjeta}>
              <Text style={styles.precio}>{precioReferencial(evento.precioReferencia)}</Text>
              <Button titulo="Ver detalle →" tamano="sm" onPress={verDetalle} />
            </View>
          </View>
        </>
      )}
    </Elevable>
  );
}

// Tarjeta de "cómo funciona": al pasar el mouse se levanta y su ícono se menea
function TarjetaPaso({ paso, indice }: { paso: (typeof pasos)[number]; indice: number }) {
  return (
    <Elevable
      inclinacion={indice === 1 ? 0 : indice === 0 ? -1.5 : 1.5}
      contenedor={styles.flex}
      style={[styles.pasoWeb, vidrio]}
    >
      {(progreso) => (
        <>
          <Animated.View
            style={{
              transform: [
                {
                  rotate: progreso.interpolate({
                    inputRange: [0, 0.25, 0.5, 0.75, 1],
                    outputRange: ['0deg', '-12deg', '10deg', '-6deg', '0deg'],
                  }),
                },
                { scale: progreso.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) },
              ],
            }}
          >
            <MiniTile icono={paso.icono} degradado={paso.degradado} tamano={58} />
          </Animated.View>
          <View style={styles.flex}>
            <Text style={styles.tituloPasoWeb}>{paso.titulo}</Text>
            <Text style={styles.textoPasoWeb}>{paso.texto}</Text>
          </View>
        </>
      )}
    </Elevable>
  );
}

function BienvenidaWeb() {
  const { eventos, texto, proximo } = usePlanes();
  const scroll = useRef<ScrollView>(null);
  const { height } = useVentana();
  const [posiciones, setPosiciones] = useState({ pasos: 0, imperdibles: 0 });
  // Las tarjetas entran animadas cuando su sección aparece en pantalla.
  // Se guarda hasta dónde se bajó (de 100 en 100) para no redibujar en cada pixel
  const [bajado, setBajado] = useState(0);
  const seVe = (y: number) => y > 0 && y < bajado + height * 0.85;
  const [busqueda, setBusqueda] = useState('');
  const primero = eventos[0];
  const ir = (y: number) => scroll.current?.scrollTo({ y: Math.max(0, y - 110), animated: true });
  const buscar = () => irAVistazo(busqueda.trim() ? { q: busqueda.trim() } : {});

  return (
    <View style={styles.flex}>
      <ScrollView
        ref={scroll}
        contentContainerStyle={styles.scrollWeb}
        onScroll={(e) => {
          const y = Math.floor(e.nativeEvent.contentOffset.y / 100) * 100;
          if (y > bajado) setBajado(y);
        }}
        scrollEventThrottle={100}
      >
        <View
          style={[
            StyleSheet.absoluteFill,
            fondoCss(
              'linear-gradient(180deg, #BFE6FA 0px, #D8EFFB 340px, #EEF8FD 720px, #FFFFFF 1100px, #F4FBEC 1550px, #E6F5D6 100%)',
            ),
          ]}
          pointerEvents="none"
        >
          <View
            style={[
              styles.halo,
              fondoCss('radial-gradient(circle, rgba(255,255,255,0.95), rgba(255,255,255,0) 65%)'),
            ]}
          />
          {[
            { left: 60, top: -60, width: 110, height: 900, giro: 30 },
            { left: 200, top: -80, width: 60, height: 900, giro: 24 },
            { left: 330, top: -80, width: 34, height: 800, giro: 18 },
          ].map((r, i) => (
            <View
              key={i}
              style={[
                styles.rayo,
                {
                  left: r.left,
                  top: r.top,
                  width: r.width,
                  height: r.height,
                  transform: [{ rotate: `${r.giro}deg` }],
                },
                fondoCss('linear-gradient(180deg, rgba(255,255,255,0.75), rgba(255,255,255,0))'),
              ]}
            />
          ))}
          {[
            { left: 820, top: 20, width: 520, height: 150 },
            { left: 480, top: 140, width: 380, height: 110 },
            { left: 1100, top: 700, width: 420, height: 120 },
          ].map((n, i) => (
            <View
              key={i}
              style={[
                styles.nube,
                n,
                fondoCss(
                  'radial-gradient(ellipse, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.6) 45%, rgba(255,255,255,0) 70%)',
                ),
              ]}
            />
          ))}
          <BurbujaSuelta flotar tamano={120} style={{ left: 620, top: 40 }} />
          <BurbujaSuelta flotar indice={1} tamano={60} style={{ left: 40, top: 700 }} />
          <BurbujaSuelta flotar indice={2} tamano={80} style={{ left: 1340, top: 1300 }} />
          <BurbujaSuelta flotar indice={3} tamano={36} style={{ left: 980, top: 880 }} />
        </View>

        <View style={[styles.barraWeb, vidrio]}>
          <Logo />
          <View style={styles.navWeb}>
            <Text style={styles.enlaceNav} onPress={() => ir(posiciones.pasos)}>
              Cómo funciona
            </Text>
            <Text style={styles.enlaceNav} onPress={() => ir(posiciones.imperdibles)}>
              Imperdibles
            </Text>
            <Text style={styles.enlaceNav} onPress={() => irAVistazo()}>
              Ver planes
            </Text>
            <Text style={styles.enlaceNav} onPress={irALogin}>
              Iniciar sesión
            </Text>
            <Button titulo="Crear cuenta" onPress={irARegistro} />
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroTexto}>
            <PastillaPlanes
              texto={texto}
              style={styles.alInicio}
              onPress={proximo ? () => irAVistazo({ evento: String(proximo.id) }) : undefined}
            />
            <Titulo
              texto="Encuentra qué hacer,"
              acento="cerca de ti."
              color="ambar"
              tamano={64}
              fluido={{ min: 40, max: 56 }}
              style={styles.tituloHero}
            />
            <Text style={styles.introWeb}>
              Ferias, tocadas, cafés y rutas en Lima, con cómo llegar en transporte público. Suelta
              el celu un rato y sal a vivirlo.
            </Text>
            <View style={[styles.buscador, vidrio]}>
              <Icono nombre="search" tamano={18} color="#7A6874" />
              <TextInput
                value={busqueda}
                onChangeText={setBusqueda}
                onSubmitEditing={buscar}
                placeholder="¿Qué plan buscas?"
                placeholderTextColor="#7A6874"
                style={styles.campoBuscar}
              />
              <Button titulo="Explorar →" onPress={buscar} />
            </View>
            <View style={styles.moods}>
              {moods.map((m) => {
                const c = estiloDeCategoria(m);
                return (
                  <MosaicoCategoria
                    key={m}
                    etiqueta={nombreMood[m] ?? m}
                    icono={c.icono}
                    degradado={[c.mosaico[0], c.mosaico[1]]}
                    onPress={() => irAVistazo({ categoria: m })}
                  />
                );
              })}
            </View>
          </View>
          <View style={styles.ladoEscena}>
            <EscenaBienvenida web alTocarFoto={(categoria) => irAVistazo({ categoria })}>
              {primero ? (
                <View style={[styles.miniEvento, vidrio]}>
                  {primero.imagenUrl ? (
                    <Image source={{ uri: primero.imagenUrl }} style={styles.fotoMini} />
                  ) : (
                    <Image source={fotos.feria} style={styles.fotoMini} />
                  )}
                  <View style={styles.flex}>
                    <Text style={styles.tituloMini} numberOfLines={1}>
                      {primero.titulo}
                    </Text>
                    {primero.lugar.paraderoCercano ? (
                      <View style={styles.filaMini}>
                        <Icono nombre="bus" tamano={12} color="#2F86C2" />
                        <Text style={styles.textoMini} numberOfLines={1}>
                          {primero.lugar.paraderoCercano}
                          {primero.lugar.minutosAPie
                            ? ` · ${primero.lugar.minutosAPie} min a pie`
                            : ''}
                        </Text>
                      </View>
                    ) : (
                      <Text style={styles.textoMini}>{primero.lugar.distrito}</Text>
                    )}
                    <Text style={styles.enlaceMini} onPress={() => comoLlegar(primero)}>
                      Cómo llegar →
                    </Text>
                  </View>
                </View>
              ) : null}
            </EscenaBienvenida>
          </View>
        </View>

        <View
          style={styles.seccion}
          onLayout={(e) => setPosiciones((p) => ({ ...p, pasos: e.nativeEvent.layout.y }))}
        >
          <View style={styles.pasosWeb}>
            {pasos.map((p, i) => (
              <Aparecer
                key={p.titulo}
                visible={seVe(posiciones.pasos)}
                retraso={i * 140}
                style={styles.flex}
              >
                <TarjetaPaso paso={p} indice={i} />
              </Aparecer>
            ))}
          </View>
        </View>

        {eventos.length > 0 ? (
          <View
            style={styles.seccion}
            onLayout={(e) =>
              setPosiciones((p) => ({
                ...p,
                imperdibles: e.nativeEvent.layout.y,
              }))
            }
          >
            <View style={styles.cabeceraSeccion}>
              <View>
                <View style={styles.filaTitulo}>
                  <Bolita />
                  <Titulo texto="Imperdibles de" acento="esta semana" color="ambar" tamano={36} />
                </View>
                <Text style={styles.subSeccion}>
                  Planes elegidos a mano por colectivos y artistas limeños.
                </Text>
              </View>
              <Text style={styles.enlaceVerde} onPress={() => irAVistazo()}>
                Ver más planes →
              </Text>
            </View>
            <View style={styles.pasosWeb}>
              {eventos.slice(0, 3).map((e, i) => (
                <Aparecer
                  key={e.id}
                  visible={seVe(posiciones.imperdibles)}
                  retraso={i * 160}
                  style={styles.flex}
                >
                  <TarjetaImperdible evento={e} indice={i} />
                </Aparecer>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.seccionCta}>
          <View
            style={[
              styles.cta,
              vidrio,
              fondoCss('linear-gradient(135deg, rgba(255,240,236,0.95), rgba(241,250,230,0.95))'),
            ]}
          >
            <BurbujaSuelta tamano={110} style={{ left: 60, top: 30 }} />
            <BurbujaSuelta tamano={60} style={{ right: 110, bottom: 30 }} />
            <Titulo
              texto="¿Listo para salir de la"
              acento="rutina?"
              color="ambar"
              tamano={44}
              style={styles.centrado}
            />
            <Text style={styles.textoCta}>
              Ferias, tocadas y rutas a la vuelta de tu casa. Tú solo elige y sal.
            </Text>
            <View style={[styles.fila, styles.filaCentro]}>
              <Button titulo="Crear cuenta →" onPress={irARegistro} />
              <Button titulo="Iniciar sesión" variante="secundario" onPress={irALogin} />
            </View>
          </View>
        </View>

        <View style={styles.pie}>
          <View>
            <Logo tamano={19} />
            <Text style={styles.textoPie}>
              © {new Date().getFullYear()} RunaGo. Hecho en Lima, Perú.
            </Text>
          </View>
          <Text style={styles.textoPie}>
            Cómo funciona · Comunidad · Términos · Privacidad · Soporte
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Recorta los adornos que quedan fuera de la pantalla (si no, la página entera hace scroll)
  raiz: { flex: 1, overflow: 'hidden' },
  flex: { flex: 1, minWidth: 0 },
  fila: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  filaCentro: { justifyContent: 'center' },
  centrado: { textAlign: 'center' },
  alInicio: { alignSelf: 'flex-start' },
  scrollMovil: { paddingBottom: 24 },
  cabeceraMovil: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  pastillaMovil: {
    position: 'absolute',
    top: 352,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 4,
  },
  cuerpoMovil: { paddingHorizontal: 20, gap: 10, marginTop: 4 },
  introMovil: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    lineHeight: 19,
    color: '#7A6874',
    marginTop: -2,
  },
  pasosMovil: { flexDirection: 'row', gap: 8, marginTop: 4, marginBottom: 6 },
  pasoMovil: {
    flex: 1,
    borderRadius: 18,
    padding: 8,
    alignItems: 'center',
    gap: 3,
  },
  miniTile: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    boxShadow: '0px 6px 12px rgba(0,0,0,0.1), inset 0px -5px 10px rgba(0,0,0,0.06)',
  },
  tituloPasoMovil: {
    fontFamily: fonts.extrabold,
    fontSize: 11.5,
    color: '#3A2E39',
    marginTop: 4,
  },
  cortoPaso: { fontFamily: fonts.semibold, fontSize: 10, color: '#7A6874' },
  scrollWeb: { minHeight: '100%' },
  halo: {
    position: 'absolute',
    left: -200,
    top: -260,
    width: 700,
    height: 700,
    borderRadius: 350,
  },
  rayo: { position: 'absolute', borderRadius: 60, transformOrigin: 'top' },
  nube: { position: 'absolute', borderRadius: 999 },
  barraWeb: {
    width: 'calc(100% - 56px)' as DimensionValue, // deja 28 px a cada lado
    maxWidth: layout.anchoWeb - 56,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 30,
    zIndex: 5,
  },
  navWeb: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 26,
  },
  enlaceNav: { fontFamily: fonts.bold, fontSize: 14, color: '#7A6874' },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 30,
    paddingHorizontal: 64,
    paddingTop: 40,
    paddingBottom: 30,
    maxWidth: layout.anchoWeb,
    width: '100%',
    alignSelf: 'center',
  },
  heroTexto: { flex: 5, minWidth: 0 },
  ladoEscena: { flex: 6, minWidth: 0, alignItems: 'center' },
  tituloHero: { letterSpacing: -1.8, marginTop: 18 },
  introWeb: {
    fontFamily: fonts.semibold,
    fontSize: 18,
    lineHeight: 29,
    color: '#7A6874',
    marginTop: 18,
    marginBottom: 26,
    maxWidth: 520,
  },
  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingRight: 8,
    paddingLeft: 20,
    borderRadius: 999,
    marginTop: 28,
    maxWidth: 540,
  },
  campoBuscar: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: '#3A2E39',
    outlineStyle: 'none',
  } as object,
  moods: { flexDirection: 'row', gap: 10, marginTop: 22 },
  miniEvento: {
    position: 'absolute',
    left: 220,
    top: 455,
    zIndex: 4,
    borderRadius: 22,
    padding: 12,
    width: 250,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  fotoMini: { width: 56, height: 56, borderRadius: 14 },
  tituloMini: { fontFamily: fonts.extrabold, fontSize: 13, color: '#3A2E39' },
  filaMini: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  textoMini: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    color: '#7A6874',
    flexShrink: 1,
  },
  enlaceMini: {
    fontFamily: fonts.extrabold,
    fontSize: 12,
    color: '#4E8A2A',
    marginTop: 2,
  },
  seccion: {
    paddingHorizontal: 64,
    paddingVertical: 30,
    maxWidth: layout.anchoWeb,
    width: '100%',
    alignSelf: 'center',
  },
  pasosWeb: { flexDirection: 'row', gap: 24 },
  pasoWeb: {
    flex: 1,
    borderRadius: 26,
    padding: 22,
    flexDirection: 'row',
    gap: 16,
    alignItems: 'flex-start',
  },
  tituloPasoWeb: {
    fontFamily: fonts.extrabold,
    fontSize: 19,
    color: '#3A2E39',
  },
  textoPasoWeb: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    lineHeight: 22,
    color: '#7A6874',
    marginTop: 4,
  },
  cabeceraSeccion: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 10,
    marginBottom: 22,
  },
  filaTitulo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  subSeccion: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: '#7A6874',
    marginTop: 6,
    marginLeft: 24,
  },
  enlaceVerde: { fontFamily: fonts.extrabold, fontSize: 14, color: '#4E8A2A' },
  enlaceVistazo: {
    fontFamily: fonts.bold,
    fontSize: 14,
    color: '#4E8A2A',
    textAlign: 'center',
    paddingVertical: 4,
  },
  tarjeta: { flex: 1, borderRadius: 28, overflow: 'hidden' },
  fotoTarjeta: { height: 210, overflow: 'hidden' },
  chipFoto: {
    position: 'absolute',
    fontFamily: fonts.bold,
    fontSize: 11,
    paddingVertical: 5,
    paddingHorizontal: 11,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.9)',
    color: '#3A2E39',
  },
  chipArriba: { left: 14, top: 14 },
  chipAbajo: { left: 14, bottom: 14 },
  corazon: {
    position: 'absolute',
    right: 14,
    top: 14,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cuerpoTarjeta: { paddingVertical: 18, paddingHorizontal: 20, flex: 1 },
  tituloTarjeta: {
    fontFamily: fonts.extrabold,
    fontSize: 18,
    color: '#3A2E39',
    marginBottom: 6,
  },
  textoTarjeta: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 19,
    color: '#7A6874',
  },
  pieTarjeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 'auto',
    paddingTop: 14,
    borderTopWidth: 1.5,
    borderColor: '#F3E6E3',
  },
  precio: { fontFamily: fonts.bold, fontSize: 13, color: '#3A2E39' },
  seccionCta: {
    paddingHorizontal: 64,
    paddingTop: 40,
    paddingBottom: 60,
    maxWidth: layout.anchoWeb,
    width: '100%',
    alignSelf: 'center',
  },
  cta: {
    borderRadius: 40,
    padding: 50,
    alignItems: 'center',
    overflow: 'hidden',
  },
  textoCta: {
    fontFamily: fonts.semibold,
    fontSize: 16,
    color: '#7A6874',
    marginTop: 12,
    marginBottom: 24,
    textAlign: 'center',
  },
  pie: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 28,
    paddingHorizontal: 64,
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderTopWidth: 2,
    borderColor: '#FFFFFF',
  },
  textoPie: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: '#7A6874',
    marginTop: 2,
  },
});
