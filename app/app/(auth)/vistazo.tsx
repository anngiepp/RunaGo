import { useEffect, useState } from 'react';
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
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Button,
  Fondo,
  Icono,
  Logo,
  MapaEventos,
  MosaicoCategoria,
  PortadaEvento,
  Titulo,
} from '@/components';
import { Aparecer, Elevable } from '@/components/Animaciones';
import { useEsMovil } from '@/hooks/useEsMovil';
import { estiloDeCategoria } from '@/lib/categorias';
import { fechaCorta, fechaYHorario, horaCorta, precioReferencial } from '@/lib/formato';
import { construirUrlComoLlegar } from '@/lib/urlComoLlegar';
import { buscarEventos, listarCategorias } from '@/services/eventos';
import { fonts, layout, vidrio } from '@/theme';
import type { Categoria, Evento } from '@/types';

const irARegistro = () => router.push('/registro');
const irALogin = () => router.push('/login');

// Para mirar planes sin cuenta: buscar, filtrar por categoría y ver cómo llegar.
// Guardar o armar un plan sí pide registrarse
export default function VistazoScreen() {
  const esMovil = useEsMovil();
  const params = useLocalSearchParams<{ q?: string; categoria?: string; evento?: string }>();
  const [texto, setTexto] = useState(params.q ?? '');
  const [busqueda, setBusqueda] = useState(params.q ?? '');
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [categoria, setCategoria] = useState(params.categoria ?? '');
  const [elegidoId, setElegidoId] = useState<number | undefined>(
    params.evento ? Number(params.evento) : undefined,
  );
  // Resultado de la última búsqueda; mientras su clave no coincida con la actual, está cargando
  const [resultado, setResultado] = useState<{ clave: string; eventos: Evento[]; error: string }>({
    clave: '',
    eventos: [],
    error: '',
  });

  useEffect(() => {
    listarCategorias()
      .then(setCategorias)
      .catch(() => setCategorias([]));
  }, []);

  const categoriaId = categorias.find((c) => c.nombre === categoria)?.id;
  // Si llegó una categoría por la URL, se espera a tener la lista para saber su id
  const esperandoCategoria = Boolean(categoria) && categorias.length === 0;

  const clave = `${busqueda}|${categoriaId ?? ''}`;
  const cargando = esperandoCategoria || resultado.clave !== clave;
  const { eventos, error } = resultado;

  useEffect(() => {
    if (esperandoCategoria) return;
    let vigente = true;
    buscarEventos({ texto: busqueda || undefined, categoriaId })
      .then((p) => {
        if (!vigente) return;
        setResultado({ clave, eventos: p.eventos, error: '' });
        setElegidoId((actual) =>
          p.eventos.some((e) => e.id === actual) ? actual : esMovil ? undefined : p.eventos[0]?.id,
        );
      })
      .catch((e: Error) => vigente && setResultado({ clave, eventos: [], error: e.message }));
    return () => {
      vigente = false;
    };
  }, [busqueda, categoriaId, clave, esperandoCategoria, esMovil]);

  const elegido = eventos.find((e) => e.id === elegidoId);

  function elegirCategoria(nombre: string) {
    setCategoria((actual) => (actual === nombre ? '' : nombre));
  }

  const tarjetas = eventos.map((e, i) => (
    <View key={e.id} style={esMovil ? undefined : styles.celda}>
      <Aparecer visible retraso={Math.min(i, 8) * 70}>
        <TarjetaVistazo
          evento={e}
          elegido={e.id === elegidoId}
          inclinacion={i % 2 ? 1.2 : -1.2}
          onPress={() => setElegidoId(e.id === elegidoId && esMovil ? undefined : e.id)}
        />
      </Aparecer>
      {esMovil && e.id === elegidoId ? <Detalle evento={e} /> : null}
    </View>
  ));

  return (
    <View style={styles.raiz}>
      <Fondo tono="cielo" burbujas={[{ tamano: 90, x: '92%', y: 140 }]} />
      <SafeAreaView style={styles.flex} edges={['top']}>
        <ScrollView
          contentContainerStyle={[styles.scroll, !esMovil && styles.scrollWeb]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.barra, vidrio, esMovil && styles.barraMovil]}>
            <Pressable onPress={() => router.replace('/')} accessibilityRole="link">
              <Logo tamano={esMovil ? 20 : 23} />
            </Pressable>
            <View style={styles.acciones}>
              <Text style={styles.enlace} onPress={irALogin}>
                Iniciar sesión
              </Text>
              {esMovil ? null : <Button titulo="Crear cuenta" onPress={irARegistro} />}
            </View>
          </View>

          <View style={styles.cabecera}>
            <Titulo
              texto="Echa un"
              acento="vistazo"
              color="cielo"
              tamano={esMovil ? 30 : 44}
              fluido={esMovil ? undefined : { min: 32, max: 44 }}
            />
            <Text style={styles.sub}>
              Mira los planes de Lima sin crear cuenta. Para guardarlos y armar tu salida, crea tu
              cuenta gratis.
            </Text>
          </View>

          <View style={[styles.buscador, vidrio]}>
            <Icono nombre="search" tamano={18} color="#7A6874" />
            <TextInput
              value={texto}
              onChangeText={setTexto}
              onSubmitEditing={() => setBusqueda(texto.trim())}
              placeholder="Feria, jazz, Barranco..."
              placeholderTextColor="#7A6874"
              returnKeyType="search"
              style={styles.campo}
            />
            <Button titulo="Buscar" tamano="sm" onPress={() => setBusqueda(texto.trim())} />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.categorias}>
              {categorias.map((c) => (
                <MosaicoCategoria
                  key={c.id}
                  etiqueta={c.nombre}
                  tamano={esMovil ? 50 : 56}
                  ancho={esMovil ? 70 : 78}
                  seleccionado={c.nombre === categoria}
                  onPress={() => elegirCategoria(c.nombre)}
                />
              ))}
            </View>
          </ScrollView>

          {cargando ? (
            <Text style={styles.aviso}>Buscando planes...</Text>
          ) : error ? (
            <Text style={styles.aviso}>{error}</Text>
          ) : eventos.length === 0 ? (
            <Text style={styles.aviso}>
              No encontramos planes con eso. Prueba con otra palabra o categoría.
            </Text>
          ) : esMovil ? (
            <View style={styles.lista}>{tarjetas}</View>
          ) : (
            <View style={styles.columnas}>
              <View style={styles.grilla}>{tarjetas}</View>
              <View style={styles.lateral}>
                <View style={[styles.cajaMapa, vidrio]}>
                  <MapaEventos
                    eventos={eventos}
                    elegidoId={elegidoId}
                    onElegir={(id) => id && setElegidoId(id)}
                    onVerDetalle={setElegidoId}
                    sinControles
                    sinTarjeta
                    style={styles.mapa}
                  />
                </View>
                {elegido ? <Detalle evento={elegido} /> : null}
              </View>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function TarjetaVistazo({
  evento,
  elegido,
  inclinacion,
  onPress,
}: {
  evento: Evento;
  elegido: boolean;
  inclinacion: number;
  onPress: () => void;
}) {
  const cat = estiloDeCategoria(evento.categoria.nombre);
  return (
    <Elevable
      onPress={onPress}
      etiqueta={`Ver ${evento.titulo}`}
      inclinacion={inclinacion}
      style={[styles.tarjeta, vidrio, elegido && styles.tarjetaElegida]}
    >
      {(progreso) => (
        <>
          <View style={styles.foto}>
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                {
                  transform: [
                    { scale: progreso.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] }) },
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
            <Text style={[styles.chip, { backgroundColor: cat.fondo, color: cat.texto }]}>
              {evento.categoria.nombre}
            </Text>
          </View>
          <View style={styles.cuerpo}>
            <Text style={styles.titulo} numberOfLines={1}>
              {evento.titulo}
            </Text>
            <View style={styles.linea}>
              <Icono nombre="cal" tamano={13} color="#D9483F" />
              <Text style={[styles.dato, styles.flex]} numberOfLines={1}>
                {fechaCorta(evento.fechaInicio)} · {horaCorta(evento.fechaInicio)}
              </Text>
            </View>
            <View style={styles.linea}>
              <Icono nombre="pin" tamano={13} color="#D9483F" />
              <Text style={[styles.dato, styles.flex]} numberOfLines={1}>
                {evento.lugar.nombre} · {evento.lugar.distrito}
              </Text>
            </View>
            <Text style={styles.precio}>{precioReferencial(evento.precioReferencia)}</Text>
          </View>
        </>
      )}
    </Elevable>
  );
}

function Detalle({ evento }: { evento: Evento }) {
  const cat = estiloDeCategoria(evento.categoria.nombre);
  function comoLlegar() {
    Linking.openURL(construirUrlComoLlegar({ latitud: evento.latitud, longitud: evento.longitud }));
  }
  return (
    <Aparecer key={evento.id} visible>
      <View style={[styles.detalle, vidrio]}>
        <Text style={[styles.chipDetalle, { backgroundColor: cat.fondo, color: cat.texto }]}>
          {evento.categoria.nombre}
        </Text>
        <Text style={styles.tituloDetalle}>{evento.titulo}</Text>
        <Text style={styles.descripcion} numberOfLines={4}>
          {evento.descripcion}
        </Text>
        <View style={styles.linea}>
          <Icono nombre="cal" tamano={14} color="#D9483F" />
          <Text style={[styles.dato, styles.flex]}>
            {fechaYHorario(evento.fechaInicio, evento.fechaFin)}
          </Text>
        </View>
        <View style={styles.linea}>
          <Icono nombre="pin" tamano={14} color="#D9483F" />
          <Text style={[styles.dato, styles.flex]}>
            {evento.lugar.nombre} · {evento.lugar.direccion}
          </Text>
        </View>
        {evento.lugar.paraderoCercano ? (
          <View style={styles.linea}>
            <Icono nombre="bus" tamano={14} color="#2F86C2" />
            <Text style={[styles.dato, styles.flex]}>
              {evento.lugar.paraderoCercano}
              {evento.lugar.minutosAPie ? ` · ${evento.lugar.minutosAPie} min a pie` : ''}
            </Text>
          </View>
        ) : null}
        <Text style={styles.dato}>
          {precioReferencial(evento.precioReferencia)} referencial · Organiza{' '}
          {evento.organizador.nombre}
        </Text>
        <View style={styles.botones}>
          <Button
            titulo="Cómo llegar"
            iconoIzquierda="pin"
            onPress={comoLlegar}
            style={styles.flex}
          />
          <Button
            titulo="Guardar"
            iconoIzquierda="heart"
            variante="secundario"
            onPress={irARegistro}
            style={styles.flex}
          />
        </View>
        <Text style={styles.nota}>Para guardar planes necesitas una cuenta gratis.</Text>
      </View>
    </Aparecer>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1, overflow: 'hidden' },
  flex: { flex: 1, minWidth: 0 },
  scroll: { paddingHorizontal: 18, paddingBottom: 40, gap: 16 },
  scrollWeb: {
    width: '100%',
    maxWidth: layout.anchoWeb,
    alignSelf: 'center',
    paddingHorizontal: 28,
    paddingBottom: 56,
    gap: 20,
  },
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 999,
  },
  barraMovil: { marginTop: 8, paddingVertical: 10, paddingHorizontal: 18 },
  acciones: { flexDirection: 'row', alignItems: 'center', gap: 22 },
  enlace: { fontFamily: fonts.bold, fontSize: 15, color: '#3A2E39' },
  cabecera: { gap: 6, marginTop: 6 },
  sub: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 22,
    color: '#6E5E69',
    maxWidth: 620,
  },
  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 18,
    paddingRight: 8,
    paddingVertical: 8,
    borderRadius: 999,
    maxWidth: 640,
  },
  campo: { flex: 1, minWidth: 0, fontFamily: fonts.semibold, fontSize: 15, color: '#2F2A3A' },
  categorias: { flexDirection: 'row', gap: 6, paddingVertical: 4 },
  aviso: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: '#6E5E69',
    textAlign: 'center',
    marginTop: 30,
  },
  lista: { gap: 14 },
  columnas: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  grilla: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 18 },
  celda: { flexBasis: '45%', flexGrow: 1, minWidth: 0 },
  lateral: { width: 380, gap: 16 },
  cajaMapa: { height: 260, borderRadius: 26, overflow: 'hidden' },
  mapa: { flex: 1 },
  tarjeta: { borderRadius: 24, overflow: 'hidden' },
  tarjetaElegida: { borderWidth: 2, borderColor: '#8CC63F' },
  foto: { height: 150, overflow: 'hidden', justifyContent: 'flex-start' },
  chip: {
    alignSelf: 'flex-start',
    margin: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  cuerpo: { padding: 14, gap: 5 },
  titulo: { fontFamily: fonts.extrabold, fontSize: 16, color: '#2F2A3A' },
  linea: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dato: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 19, color: '#6E5E69' },
  precio: { fontFamily: fonts.extrabold, fontSize: 14, color: '#4E8A2A', marginTop: 2 },
  detalle: { borderRadius: 26, padding: 20, gap: 9, marginTop: 10 },
  chipDetalle: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
    fontFamily: fonts.bold,
    fontSize: 11,
  },
  tituloDetalle: { fontFamily: fonts.extrabold, fontSize: 20, lineHeight: 25, color: '#2F2A3A' },
  descripcion: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 21, color: '#5A4B56' },
  botones: { flexDirection: 'row', gap: 10, marginTop: 6 },
  nota: { fontFamily: fonts.semibold, fontSize: 12, color: '#9A8893', textAlign: 'center' },
});
