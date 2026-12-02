import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import {
  Alerta,
  Brillo,
  Button,
  Cargando,
  Icono,
  ListaParadas,
  MapaRuta,
  PideSesion,
  Screen,
  Segmentado,
  TarjetaRuta,
  Titulo,
} from '@/components';
import { useEsMovil } from '@/hooks/useEsMovil';
import { abrirComoLlegar, abrirRutaPlan } from '@/lib/comoLlegar';
import { useFavoritos } from '@/context/FavoritosContext';
import { ApiError } from '@/lib/api';
import { fechaCorta } from '@/lib/formato';
import { obtenerPlan } from '@/services/favoritos';
import { quitarRutaDelPlan } from '@/services/rutas';
import { fonts, vertical, vidrio } from '@/theme';
import type { Plan, RutaResumen, Tramo } from '@/types';
import { Aparecer } from '@/components/Animaciones';

type Parada = Plan['paradas'][number];

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const DIAS_CORTOS = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];
const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

type SeccionPlan = 'todo' | 'rutas' | 'eventos';

const notas: Record<SeccionPlan, string> = {
  todo: 'Tu salida completa, día por día: los eventos que agregaste y los de tus rutas.',
  rutas: 'Rutas que agregaste completas. Si la quitas, salen sus eventos de tu plan.',
  eventos: 'Eventos que agregaste uno por uno, sin contar los que vienen de una ruta.',
};

function RutaDelPlan({
  ruta,
  onQuitada,
  onError,
}: {
  ruta: RutaResumen;
  onQuitada: () => void;
  onError: (mensaje: string) => void;
}) {
  const esMovil = useEsMovil();
  const [quitando, setQuitando] = useState(false);

  async function quitar() {
    setQuitando(true);
    try {
      await quitarRutaDelPlan(ruta.id);
      onQuitada();
    } catch (e) {
      onError(e instanceof Error ? e.message : 'No pudimos quitar la ruta de tu plan');
      setQuitando(false);
    }
  }

  return (
    <View style={[styles.rutaPlan, !esMovil && styles.rutaPlanWeb]}>
      <TarjetaRuta
        nombre={ruta.nombre}
        subtitulo={ruta.descripcion}
        creadaPor={ruta.organizador?.nombre ?? 'RunaGo'}
        deOrganizador={Boolean(ruta.organizador)}
        paradas={ruta.eventos}
        totalEventos={ruta.totalEventos}
        tipo={ruta.tipo}
        dias={ruta.dias}
        altoFotos={120}
        onPress={() => router.push(`/ruta/${ruta.id}`)}
      />
      <Button
        titulo="Quitar de mi plan"
        variante="secundario"
        tamano="sm"
        iconoIzquierda="x"
        cargando={quitando}
        onPress={quitar}
      />
    </View>
  );
}

function enLima(fecha: string) {
  return new Date(new Date(fecha).getTime() - 5 * 60 * 60 * 1000);
}

type Dia = { clave: string; fecha: Date; paradas: Parada[] };

// Agrupa las paradas por día (en hora de Lima)
function agruparPorDia(paradas: Parada[]): Dia[] {
  const dias: Dia[] = [];
  for (const parada of paradas) {
    const clave = fechaCorta(parada.fechaInicio);
    const dia = dias.find((d) => d.clave === clave);
    if (dia) dia.paradas.push(parada);
    else dias.push({ clave, fecha: enLima(parada.fechaInicio), paradas: [parada] });
  }
  return dias;
}

function minutosDelDia(dia: Dia, tramos: Tramo[]) {
  const ids = dia.paradas.map((p) => p.id);
  return tramos
    .filter((t) => ids.includes(t.desdeEventoId) && ids.includes(t.hastaEventoId))
    .reduce((suma, t) => suma + t.minutos, 0);
}

function nombreDia(dia: Dia) {
  return `${DIAS[dia.fecha.getUTCDay()]} ${dia.fecha.getUTCDate()}`;
}

function PlanVacio() {
  return (
    <View style={styles.vacio}>
      <View style={[styles.ilustracion, vertical('#FFE2D4', '#F2A07F')]}>
        <Brillo />
        <Icono nombre="plan" tamano={54} color="#3A2E39" grosor={1.8} />
      </View>
      <Titulo
        texto="Tu plan está"
        acento="vacío"
        color="coral"
        tamano={24}
        style={styles.centrado}
      />
      <Text style={styles.textoVacio}>
        Agrega eventos o una ruta completa y aquí verás tu día ordenado, con cómo llegar entre
        paradas.
      </Text>
      <Button
        titulo="Explorar eventos"
        iconoIzquierda="home"
        onPress={() => router.navigate('/')}
      />
      <Text style={styles.enlace} onPress={() => router.navigate('/rutas')}>
        Ver rutas armadas
      </Text>
    </View>
  );
}

export default function PlanScreen() {
  const { alternarPlan, recargar } = useFavoritos();
  const [plan, setPlan] = useState<Plan>();
  const [seccion, setSeccion] = useState<SeccionPlan>('todo');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [sinSesion, setSinSesion] = useState(false);
  const [errorAccion, setErrorAccion] = useState('');
  const [quitando, setQuitando] = useState<number>();
  const [diaElegido, setDiaElegido] = useState<string>();
  const esMovil = useEsMovil();

  const cargar = useCallback(() => {
    return obtenerPlan()
      .then((datos) => {
        setPlan(datos);
        setError('');
      })
      .catch((e: Error) => {
        setSinSesion(e instanceof ApiError && e.status === 401);
        setError(e.message);
      })
      .finally(() => setCargando(false));
  }, []);

  // El plan se arma en la API: se pide cada vez que se entra a la pestaña
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  function reintentar() {
    setCargando(true);
    cargar();
  }

  async function quitar(eventoId: number) {
    setErrorAccion('');
    setQuitando(eventoId);
    try {
      await alternarPlan(eventoId);
      await cargar();
    } catch (e) {
      setErrorAccion(e instanceof Error ? e.message : 'No pudimos quitarlo del plan');
    } finally {
      setQuitando(undefined);
    }
  }

  const paradas = plan?.paradas ?? [];
  const tramos = plan?.tramos ?? [];
  const vacio = paradas.length === 0;
  // Los eventos que vienen de una ruta del plan van con su ruta; el resto son "mis eventos"
  const rutasPlan = plan?.rutas ?? [];
  const idsDeRutas = new Set(rutasPlan.flatMap((ruta) => ruta.eventos.map((e) => e.id)));
  const sueltas = paradas.filter((p) => !idsDeRutas.has(p.id));
  const visibles = seccion === 'eventos' ? sueltas : paradas;
  const diasTodos = agruparPorDia(paradas);
  const dias = seccion === 'eventos' ? agruparPorDia(sueltas) : diasTodos;
  const diaActual = dias.find((d) => d.clave === diaElegido) ?? dias[0];

  const fechasTexto = diasTodos.length
    ? diasTodos.length === 1
      ? `${DIAS[diasTodos[0].fecha.getUTCDay()]} ${diasTodos[0].fecha.getUTCDate()} de ${MESES[diasTodos[0].fecha.getUTCMonth()]}`
      : `${diasTodos
          .slice(0, -1)
          .map((d) => `${DIAS[d.fecha.getUTCDay()].slice(0, 3)} ${d.fecha.getUTCDate()}`)
          .join(
            ', ',
          )} y ${DIAS[diasTodos[diasTodos.length - 1].fecha.getUTCDay()].slice(0, 3)} ${diasTodos[diasTodos.length - 1].fecha.getUTCDate()} de ${MESES[diasTodos[diasTodos.length - 1].fecha.getUTCMonth()]}`
    : '';
  const subtitulo = vacio
    ? 'Aún no hay paradas'
    : `${paradas.length} ${paradas.length === 1 ? 'parada' : 'paradas'} · ${fechasTexto}`;

  function compartir() {
    const texto = diasTodos
      .map((d) => `${nombreDia(d)}: ${d.paradas.map((p) => p.titulo).join(' → ')}`)
      .join('\n');
    Share.share({ message: `Mi plan en RunaGo\n${texto}` }).catch(() => undefined);
  }

  async function verMapaDelDia(dia: Dia) {
    try {
      if (dia.paradas.length > 1) await abrirRutaPlan(dia.paradas.map((p) => p.lugar));
      else await abrirComoLlegar(dia.paradas[0].lugar);
    } catch (e) {
      setErrorAccion(e instanceof Error ? e.message : 'No pudimos abrir Google Maps.');
    }
  }

  async function comoLlegarPrimera(dia: Dia) {
    try {
      await abrirComoLlegar(dia.paradas[0].lugar);
    } catch (e) {
      setErrorAccion(e instanceof Error ? e.message : 'No pudimos abrir Google Maps.');
    }
  }

  const estado = cargando ? (
    <View style={styles.estado}>
      <Cargando mensaje="Armando tu plan..." />
    </View>
  ) : sinSesion ? (
    <PideSesion />
  ) : error ? (
    <View style={styles.estado}>
      <Alerta mensaje={error} />
      <Button titulo="Reintentar" variante="contorno" iconoIzquierda="retry" onPress={reintentar} />
    </View>
  ) : vacio ? (
    <PlanVacio />
  ) : null;

  const selector = estado ? null : (
    <View style={styles.selector}>
      <Segmentado
        opciones={[
          { valor: 'todo', etiqueta: esMovil ? 'Todo' : `Todo · ${paradas.length}` },
          { valor: 'rutas', etiqueta: `Rutas · ${rutasPlan.length}` },
          { valor: 'eventos', etiqueta: esMovil ? 'Eventos' : `Mis eventos · ${sueltas.length}` },
        ]}
        valor={seccion}
        onCambiar={setSeccion}
        style={!esMovil && styles.segWeb}
      />
      <Text style={styles.notaSeccion}>{notas[seccion]}</Text>
    </View>
  );

  const listaRutas =
    rutasPlan.length === 0 ? (
      <View style={styles.estado}>
        <Text style={styles.tituloSeccionVacia}>Aún no agregas rutas completas</Text>
        <Text style={styles.textoSeccionVacia}>
          Abre una ruta y toca “Agregar a mi plan” para sumar todas sus paradas de una vez.
        </Text>
        <Button
          titulo="Ver rutas"
          iconoIzquierda="route"
          onPress={() => router.navigate('/rutas')}
        />
      </View>
    ) : (
      <View style={[styles.listaRutas, !esMovil && styles.listaRutasWeb]}>
        {errorAccion ? <Alerta mensaje={errorAccion} /> : null}
        {rutasPlan.map((ruta) => (
          <RutaDelPlan
            key={ruta.id}
            ruta={ruta}
            onError={setErrorAccion}
            onQuitada={() => {
              recargar();
              cargar();
            }}
          />
        ))}
      </View>
    );

  const sinSueltas = (
    <View style={styles.estado}>
      <Text style={styles.tituloSeccionVacia}>Todos tus eventos vienen de rutas</Text>
      <Text style={styles.textoSeccionVacia}>
        Agrega eventos sueltos desde Buscar o desde el detalle de cada evento.
      </Text>
      <Button
        titulo="Buscar eventos"
        iconoIzquierda="search"
        onPress={() => router.navigate('/buscar')}
      />
    </View>
  );

  // Rutas o "mis eventos" vacío reemplazan la vista por días
  const otraSeccion =
    seccion === 'rutas'
      ? listaRutas
      : seccion === 'eventos' && sueltas.length === 0
        ? sinSueltas
        : null;

  const botonesDia = (dia: Dia) => (
    <View style={styles.botones}>
      <Button
        titulo="Añadir parada"
        variante="secundario"
        iconoIzquierda="search"
        onPress={() => router.navigate('/buscar')}
        style={[styles.flex, !esMovil && styles.botonWeb]}
      />
      <Button
        titulo="Cómo llegar"
        iconoIzquierda="pin"
        onPress={() => comoLlegarPrimera(dia)}
        style={[styles.flex, !esMovil && styles.botonWeb]}
      />
    </View>
  );

  if (esMovil) {
    return (
      <Screen tono="durazno" pestanas estiloContenido={styles.contenidoMovil}>
        <View style={styles.cabecera}>
          <View style={styles.flex}>
            <Titulo texto="Mi" acento="plan" color="coral" tamano={27} />
            <Text style={styles.subtitulo}>{subtitulo}</Text>
          </View>
          {!vacio ? (
            <Pressable
              onPress={compartir}
              accessibilityRole="button"
              accessibilityLabel="Compartir mi plan"
              style={[styles.redondo, vidrio]}
            >
              <Brillo redondo />
              <Icono nombre="share" tamano={19} color="#3A2E39" />
            </Pressable>
          ) : null}
        </View>
        {selector}
        {estado ?? otraSeccion ?? (
          <>
            {dias.length > 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filaDias}
                style={styles.sangria}
              >
                {dias.map((d) => {
                  const activo = d.clave === diaActual?.clave;
                  return (
                    <Pressable
                      key={d.clave}
                      onPress={() => setDiaElegido(d.clave)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: activo }}
                      style={[
                        styles.dia,
                        activo && [vertical('#FFD9C8', '#F2A07F'), styles.diaActivo],
                      ]}
                    >
                      {activo ? <Brillo /> : null}
                      <Text style={[styles.diaCorto, activo && styles.diaCortoActivo]}>
                        {DIAS_CORTOS[d.fecha.getUTCDay()]}
                      </Text>
                      <Text style={[styles.diaNumero, activo && styles.diaNumeroActivo]}>
                        {d.fecha.getUTCDate()}
                      </Text>
                      <Text
                        style={[
                          styles.diaCorto,
                          activo && styles.diaCortoActivo,
                          styles.diaParadas,
                        ]}
                      >
                        {d.paradas.length} {d.paradas.length === 1 ? 'parada' : 'paradas'}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            ) : null}
            {diaActual ? (
              <>
                <View style={[styles.resumen, vidrio]}>
                  <View style={[styles.cuadro, vertical('#E3F1FB', '#8FC6EA')]}>
                    <Icono nombre="route" tamano={17} color="#1F4F73" />
                  </View>
                  <View style={styles.flex}>
                    <Text style={styles.tituloResumen}>
                      {nombreDia(diaActual)} · {minutosDelDia(diaActual, tramos)} min en traslados
                    </Text>
                    <Text style={styles.detalleResumen}>
                      {new Set(diaActual.paradas.map((p) => p.lugar.distrito)).size === 1
                        ? `Todo en ${diaActual.paradas[0].lugar.distrito}`
                        : 'Varios distritos'}
                    </Text>
                  </View>
                  <Text style={styles.enlace} onPress={() => verMapaDelDia(diaActual)}>
                    Ver mapa
                  </Text>
                </View>
                {errorAccion ? <Alerta mensaje={errorAccion} /> : null}
                <ListaParadas
                  paradas={diaActual.paradas}
                  tramos={tramos}
                  onQuitar={quitar}
                  quitando={quitando}
                  onError={setErrorAccion}
                  estilo="plan"
                  sinDias
                />
                {botonesDia(diaActual)}
              </>
            ) : null}
          </>
        )}
      </Screen>
    );
  }

  const precioDesde = visibles.reduce((suma, p) => suma + (p.precioReferencia ?? 0), 0);

  return (
    <Screen tono="durazno" pestanas anchoMaximo={1440} estiloContenido={styles.contenidoWeb}>
      <View style={styles.cabeceraWeb}>
        <View style={styles.flex}>
          <Titulo texto="Mi" acento="plan" color="coral" tamano={44} />
          <Text style={styles.subtituloWeb}>{subtitulo}</Text>
        </View>
        {!vacio && !cargando ? (
          <View style={styles.botonesCabecera}>
            <Button
              titulo="Compartir"
              variante="secundario"
              iconoIzquierda="share"
              onPress={compartir}
            />
            <Button
              titulo="Ver ruta completa"
              iconoIzquierda="route"
              onPress={() => verMapaDelDia({ clave: 'todo', fecha: new Date(), paradas })}
            />
          </View>
        ) : null}
      </View>
      {selector}
      {estado ?? otraSeccion ?? (
        <View style={styles.columnas}>
          {/* Dos días por fila, como en la vista: con más días bajan a la fila siguiente */}
          <View style={styles.grillaDias}>
            {dias.map((d, i) => (
              <Aparecer key={d.clave} visible retraso={i * 120} style={styles.celdaDia}>
                <View style={[styles.columnaDia, vidrio]}>
                  <View style={styles.cabeceraDia}>
                    <View style={styles.flex}>
                      <Text style={styles.tituloDia}>{nombreDia(d)}</Text>
                      <Text style={styles.detalleDia}>
                        {d.paradas.length} {d.paradas.length === 1 ? 'parada' : 'paradas'} ·{' '}
                        {Array.from(new Set(d.paradas.map((p) => p.lugar.distrito))).join(' y ')}
                      </Text>
                    </View>
                    <View style={styles.chipMin}>
                      <Icono nombre="clock" tamano={13} color="#7A6874" />
                      <Text style={styles.textoChipMin}>{minutosDelDia(d, tramos)} min</Text>
                    </View>
                  </View>
                  <ListaParadas
                    paradas={d.paradas}
                    tramos={tramos}
                    onQuitar={quitar}
                    quitando={quitando}
                    onError={setErrorAccion}
                    estilo="plan"
                    sinDias
                    grande
                  />
                  {botonesDia(d)}
                </View>
              </Aparecer>
            ))}
          </View>
          <View style={styles.lateral}>
            <View style={styles.mapa}>
              <MapaRuta
                paradas={visibles}
                tramos={tramos}
                style={StyleSheet.absoluteFill}
                ancho={340}
                alto={410}
                color="coral"
              />
            </View>
            <View style={[styles.resumenWeb, vidrio]}>
              <Text style={styles.tituloResumen}>Resumen del plan</Text>
              <View style={styles.datos}>
                <View style={styles.dato}>
                  <Icono nombre="stop" tamano={13} color="#9A8893" />
                  <Text style={styles.textoDato}>{visibles.length} paradas</Text>
                </View>
                <View style={styles.dato}>
                  <Icono nombre="clock" tamano={13} color="#9A8893" />
                  <Text style={styles.textoDato}>{plan?.minutosTotales ?? 0} min en traslados</Text>
                </View>
                {precioDesde > 0 ? (
                  <View style={styles.dato}>
                    <Icono nombre="tag" tamano={13} color="#9A8893" />
                    <Text style={styles.textoDato}>Desde S/ {precioDesde} ref.</Text>
                  </View>
                ) : null}
              </View>
            </View>
            {errorAccion ? <Alerta mensaje={errorAccion} /> : null}
            <Text style={styles.nota}>
              Los tiempos son estimados, en línea recta. Toca un tramo para verlo en transporte
              público.
            </Text>
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  flexMas: { flex: 1.2 },
  selector: { gap: 8 },
  segWeb: { width: 480 },
  notaSeccion: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: '#7A6874',
    paddingHorizontal: 4,
  },
  listaRutas: { gap: 14 },
  listaRutasWeb: { flexDirection: 'row', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' },
  rutaPlan: { gap: 10 },
  rutaPlanWeb: { width: '31.9%' },
  tituloSeccionVacia: {
    fontFamily: fonts.extrabold,
    fontSize: 19,
    color: '#3A2E39',
    textAlign: 'center',
  },
  textoSeccionVacia: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: '#7A6874',
    textAlign: 'center',
    maxWidth: 420,
  },
  centrado: { textAlign: 'center' },
  contenidoMovil: { paddingHorizontal: 18, paddingTop: 18, gap: 12 },
  sangria: { marginHorizontal: -18, flexGrow: 0 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  subtitulo: { fontFamily: fonts.semibold, fontSize: 12.5, color: '#7A6874', marginTop: 3 },
  redondo: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  filaDias: { gap: 8, paddingHorizontal: 18, paddingVertical: 4 },
  dia: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
  },
  diaActivo: { borderColor: '#FFFFFF', boxShadow: '0px 6px 14px rgba(217,96,78,0.25)' },
  diaCorto: { fontFamily: fonts.extrabold, fontSize: 10, letterSpacing: 0.5, color: '#A495A0' },
  diaCortoActivo: { color: '#7A2E1C' },
  diaParadas: { fontSize: 9.5, letterSpacing: 0, fontFamily: fonts.bold },
  diaNumero: { fontFamily: fonts.extrabold, fontSize: 17, lineHeight: 20, color: '#3A2E39' },
  diaNumeroActivo: { color: '#4A1A0E' },
  resumen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  cuadro: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  tituloResumen: { fontFamily: fonts.extrabold, fontSize: 12.5, color: '#3A2E39' },
  detalleResumen: { fontFamily: fonts.semibold, fontSize: 11, color: '#7A6874' },
  enlace: { fontFamily: fonts.extrabold, fontSize: 12, color: '#4E8A2A' },
  botones: { flexDirection: 'row', gap: 8, marginTop: 4 },
  estado: { minHeight: 260, justifyContent: 'center', gap: 14 },
  vacio: { alignItems: 'center', gap: 12, paddingVertical: 40, paddingHorizontal: 18 },
  ilustracion: {
    width: 120,
    height: 120,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    boxShadow: '0px 18px 30px rgba(80, 100, 130, 0.18), inset 0px -8px 14px rgba(0,0,0,0.06)',
    marginBottom: 8,
  },
  textoVacio: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: '#7A6874',
    textAlign: 'center',
    maxWidth: 420,
  },
  contenidoWeb: { paddingHorizontal: 56, paddingBottom: 40, gap: 20 },
  cabeceraWeb: { flexDirection: 'row', alignItems: 'flex-end', gap: 20 },
  subtituloWeb: { fontFamily: fonts.semibold, fontSize: 15, color: '#7A6874', marginTop: 6 },
  botonesCabecera: { flexDirection: 'row', gap: 9 },
  columnas: { flexDirection: 'row', gap: 20, alignItems: 'flex-start' },
  grillaDias: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 20,
    alignItems: 'flex-start',
  },
  celdaDia: { flexGrow: 1, flexBasis: '40%', minWidth: 0 },
  columnaDia: {
    borderRadius: 26,
    paddingVertical: 18,
    paddingHorizontal: 16,
    gap: 6,
  },
  cabeceraDia: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  tituloDia: { fontFamily: fonts.extrabold, fontSize: 18, color: '#3A2E39' },
  detalleDia: { fontFamily: fonts.semibold, fontSize: 12, color: '#7A6874' },
  chipMin: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  textoChipMin: { fontFamily: fonts.extrabold, fontSize: 11, color: '#7A6874' },
  lateral: { width: 340, gap: 14 },
  // En las tarjetas de cada día los dos botones entran en una sola línea
  botonWeb: { paddingHorizontal: 12 },
  mapa: {
    height: 410,
    borderRadius: 26,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    boxShadow: '0px 18px 40px rgba(200, 130, 100, 0.18)',
  },
  resumenWeb: { borderRadius: 22, paddingVertical: 14, paddingHorizontal: 16, gap: 8 },
  datos: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  dato: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  textoDato: { fontFamily: fonts.bold, fontSize: 12, color: '#7A6874' },
  nota: { fontFamily: fonts.semibold, fontSize: 11.5, lineHeight: 16, color: '#9A8893' },
});
