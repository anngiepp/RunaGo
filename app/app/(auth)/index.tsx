import { useEffect, useRef, useState } from 'react';
import {
  Image,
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
import { BurbujaSuelta } from '@/components/Fondo';
import { Bolita } from '@/components/Titulo';
import { useEscalaEscena } from '@/hooks/useEscalaEscena';
import { useEsMovil } from '@/hooks/useEsMovil';
import { estiloDeCategoria } from '@/lib/categorias';
import { fechaCorta, precioReferencial } from '@/lib/formato';
import { listarEventos } from '@/services/eventos';
import { fondoCss, fonts, layout, vertical, vidrio, type NombreIcono } from '@/theme';
import type { Evento } from '@/types';
import { useVentana } from '@/hooks/useVentana';

const irARegistro = () => router.push('/registro');
const irALogin = () => router.push('/login');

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
  const [total, setTotal] = useState(0);
  useEffect(() => {
    listarEventos({})
      .then((p) => {
        setEventos(p.eventos);
        setTotal(p.total);
      })
      .catch(() => setEventos([]));
  }, []);
  return {
    eventos,
    texto: total > 0 ? `${total} planes cerca de ti` : 'Planes cerca de ti hoy',
  };
}

export default function BienvenidaScreen() {
  const esMovil = useEsMovil();
  return esMovil ? <BienvenidaMovil /> : <BienvenidaWeb />;
}

function BienvenidaMovil() {
  const { width } = useVentana();
  const { texto } = usePlanes();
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
              <View style={[styles.lugar, vidrio]}>
                <Icono nombre="pin" tamano={15} color="#4E8A2A" />
                <Text style={styles.textoLugar}>Barranco, Lima</Text>
              </View>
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
                <EscenaBienvenida>
                  <View style={styles.pastillaMovil}>
                    <PastillaPlanes texto={texto} />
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
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function TarjetaImperdible({ evento }: { evento: Evento }) {
  const cat = estiloDeCategoria(evento.categoria.nombre);
  return (
    <View style={[styles.tarjeta, vidrio]}>
      <View style={styles.fotoTarjeta}>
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
          onPress={irALogin}
          accessibilityRole="button"
          accessibilityLabel="Guardar en favoritos"
          style={[styles.corazon, vidrio]}
        >
          <Brillo redondo />
          <Icono nombre="heart" tamano={16} color="#D9483F" relleno="#D9483F" />
        </Pressable>
        <Text style={[styles.chipFoto, styles.chipAbajo]}>{fechaCorta(evento.fechaInicio)}</Text>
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
          <Button titulo="Ver detalle →" tamano="sm" onPress={irALogin} />
        </View>
      </View>
    </View>
  );
}

function BienvenidaWeb() {
  const { eventos, texto } = usePlanes();
  const scroll = useRef<ScrollView>(null);
  const [posiciones, setPosiciones] = useState({ pasos: 0, imperdibles: 0 });
  const [busqueda, setBusqueda] = useState('');
  const primero = eventos[0];
  const ir = (y: number) => scroll.current?.scrollTo({ y: Math.max(0, y - 110), animated: true });

  return (
    <View style={styles.flex}>
      <ScrollView ref={scroll} contentContainerStyle={styles.scrollWeb}>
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
          <BurbujaSuelta tamano={120} style={{ left: 620, top: 40 }} />
          <BurbujaSuelta tamano={60} style={{ left: 40, top: 700 }} />
          <BurbujaSuelta tamano={80} style={{ left: 1340, top: 1300 }} />
        </View>

        <View style={[styles.barraWeb, vidrio]}>
          <Logo />
          <View style={styles.navWeb}>
            <Text style={styles.enlaceNav} onPress={() => ir(posiciones.pasos)}>
              Cómo funciona
            </Text>
            <Text style={styles.enlaceNav} onPress={() => ir(posiciones.imperdibles)}>
              Comunidad
            </Text>
            <Text style={styles.enlaceNav} onPress={irALogin}>
              Iniciar sesión
            </Text>
            <Button titulo="Crear cuenta" onPress={irARegistro} />
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroTexto}>
            <PastillaPlanes texto={texto} style={styles.alInicio} />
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
            <View style={styles.fila}>
              <Button titulo="Crear cuenta →" onPress={irARegistro} />
              <Button titulo="Iniciar sesión" variante="secundario" onPress={irALogin} />
            </View>
            <View style={[styles.buscador, vidrio]}>
              <Icono nombre="search" tamano={18} color="#7A6874" />
              <TextInput
                value={busqueda}
                onChangeText={setBusqueda}
                onSubmitEditing={irARegistro}
                placeholder="¿Qué plan buscas?"
                placeholderTextColor="#7A6874"
                style={styles.campoBuscar}
              />
              <View style={styles.zona}>
                <Icono nombre="pin" tamano={15} color="#4E8A2A" />
                <Text style={styles.textoZona}>Barranco</Text>
              </View>
              <Button titulo="Explorar →" onPress={irARegistro} />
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
                    onPress={irARegistro}
                  />
                );
              })}
            </View>
          </View>
          <View style={styles.ladoEscena}>
            <EscenaBienvenida web>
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
                    <Text style={styles.enlaceMini} onPress={irALogin}>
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
            {pasos.map((p) => (
              <View key={p.titulo} style={[styles.pasoWeb, vidrio]}>
                <MiniTile icono={p.icono} degradado={p.degradado} tamano={58} />
                <View style={styles.flex}>
                  <Text style={styles.tituloPasoWeb}>{p.titulo}</Text>
                  <Text style={styles.textoPasoWeb}>{p.texto}</Text>
                </View>
              </View>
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
              <Text style={styles.enlaceVerde} onPress={irALogin}>
                Ver todo en el mapa →
              </Text>
            </View>
            <View style={styles.pasosWeb}>
              {eventos.slice(0, 3).map((e) => (
                <TarjetaImperdible key={e.id} evento={e} />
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
  lugar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 999,
  },
  textoLugar: { fontFamily: fonts.bold, fontSize: 12.5, color: '#3A2E39' },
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
  zona: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: 12,
    borderRightWidth: 1.5,
    borderColor: '#F0E4E1',
  },
  textoZona: { fontFamily: fonts.bold, fontSize: 14, color: '#3A2E39' },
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
