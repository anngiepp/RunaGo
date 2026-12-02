import { ReactNode, useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Alerta,
  AlertaLimite,
  BotonFavorito,
  BotonPlan,
  CabeceraExplorador,
  Brillo,
  Button,
  Cargando,
  Fondo,
  Icono,
  Insignia,
  MapaDecorativo,
  PortadaEvento,
  Titulo,
  TituloSeccion,
} from '@/components';
import { useEsMovil } from '@/hooks/useEsMovil';
import { ApiError } from '@/lib/api';
import { abrirComoLlegar } from '@/lib/comoLlegar';
import { hoyEnLima } from '@/lib/fechasBusqueda';
import { fechaCorta, fechaYHorario, horaCorta, iniciales, precioReferencial } from '@/lib/formato';
import { volver } from '@/lib/navegacion';
import { listarEventos, obtenerEvento } from '@/services/eventos';
import { fondoCss, fonts, layout, type NombreIcono, vertical, vidrio } from '@/theme';
import type { Evento, EventoDetalle } from '@/types';
import { Aparecer } from '@/components/Animaciones';

const ANCHO_WEB = layout.anchoWeb - 112; // mismo ancho útil que las demás pantallas
const DIA_MS = 24 * 60 * 60 * 1000;

// Caja de dato con su cuadrito de color (Cuándo, Dónde, Precio referencial)
function Dato({
  icono,
  etiqueta,
  degradado,
  children,
}: {
  icono: NombreIcono;
  etiqueta: string;
  degradado: [string, string];
  children: ReactNode;
}) {
  return (
    <View style={styles.dato}>
      <View style={[styles.cuadroDato, vertical(degradado[0], degradado[1])]}>
        <Brillo />
        <Icono nombre={icono} tamano={17} color="#3A2E39" />
      </View>
      <View style={styles.flex}>
        <Text style={styles.etiquetaDato}>{etiqueta}</Text>
        {children}
      </View>
    </View>
  );
}

function BotonRedondo({
  icono,
  etiqueta,
  onPress,
}: {
  icono: NombreIcono;
  etiqueta: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      style={[styles.botonRedondo, vidrio]}
    >
      <Brillo redondo />
      <Icono nombre={icono} tamano={19} color="#3A2E39" />
    </Pressable>
  );
}

// Cae dentro de los próximos 7 días (contando hoy)
function esDeEstaSemana(fecha: string) {
  return hoyEnLima(new Date(fecha)) <= hoyEnLima(new Date(Date.now() + 6 * DIA_MS));
}

export default function DetalleEventoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const esMovil = useEsMovil();
  const [evento, setEvento] = useState<EventoDetalle>();
  const [parecidos, setParecidos] = useState<Evento[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [noExiste, setNoExiste] = useState(false);
  const [aviso, setAviso] = useState('');
  const [limitePlan, setLimitePlan] = useState(false);
  const [verMas, setVerMas] = useState(false);

  const cargar = useCallback(() => {
    return obtenerEvento(Number(id))
      .then((datos) => {
        setEvento(datos);
        setError('');
        // "También te puede gustar": otros eventos de la misma categoría (si falla, no se muestra)
        listarEventos({ categoriaId: datos.categoria.id })
          .then((lista) => setParecidos(lista.eventos.filter((e) => e.id !== datos.id).slice(0, 3)))
          .catch(() => setParecidos([]));
      })
      .catch((e: Error) => {
        setNoExiste(e instanceof ApiError && (e.status === 404 || e.status === 400));
        setError(e.message);
      })
      .finally(() => setCargando(false));
  }, [id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  function reintentar() {
    setCargando(true);
    cargar();
  }

  async function comoLlegar() {
    if (!evento) return;
    setAviso('');
    setLimitePlan(false);
    try {
      await abrirComoLlegar(evento.lugar);
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'No pudimos abrir Google Maps.');
    }
  }

  function compartir() {
    if (evento) Share.share({ message: `${evento.titulo} · RunaGo` }).catch(() => undefined);
  }

  function mostrarError(mensaje: string, esLimite = false) {
    setLimitePlan(esLimite);
    setAviso(mensaje);
  }

  if (cargando) {
    return (
      <View style={styles.flex}>
        <Fondo tono="rosa" />
        <Cargando mensaje="Cargando evento..." />
      </View>
    );
  }

  if (!evento) {
    return (
      <View style={styles.flex}>
        <Fondo tono="rosa" />
        <SafeAreaView style={styles.estado}>
          <View
            style={[
              styles.ilustracion,
              vertical(noExiste ? '#FDE3EC' : '#E9EEF3', noExiste ? '#E8869F' : '#B9C6D3'),
            ]}
          >
            <Brillo />
            <Icono
              nombre={noExiste ? 'search' : 'cloud'}
              tamano={50}
              color="#3A2E39"
              grosor={1.8}
            />
          </View>
          <Titulo
            texto={noExiste ? 'No encontramos ese' : 'Algo salió'}
            acento={noExiste ? 'evento' : 'mal'}
            color="rojo"
            tamano={24}
            style={styles.centrado}
          />
          {!noExiste ? <Text style={styles.textoCentrado}>{error}</Text> : null}
          {!noExiste ? (
            <Button titulo="Reintentar" iconoIzquierda="retry" onPress={reintentar} />
          ) : null}
          <Button titulo="Volver" variante="secundario" onPress={volver} />
        </SafeAreaView>
      </View>
    );
  }

  const palabras = evento.titulo.split(' ');
  const ultima = palabras.pop() ?? '';
  const titulo = (tamano: number) => (
    <Titulo texto={palabras.join(' ')} acento={ultima} color="rosa" tamano={tamano} />
  );
  const estaSemana = esDeEstaSemana(evento.fechaInicio);
  const { paraderoCercano, servicioTransporte, minutosAPie } = evento.lugar;
  const transporte = [
    paraderoCercano,
    servicioTransporte,
    minutosAPie !== null ? `${minutosAPie} min a pie` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const etiquetas = (
    <View style={styles.filaEtiquetas}>
      <Insignia texto={evento.categoria.nombre} />
      {estaSemana ? (
        <View style={styles.tag}>
          <Icono nombre="clock" tamano={12} color="#7A6874" />
          <Text style={styles.textoTag}>Esta semana</Text>
        </View>
      ) : null}
    </View>
  );

  const organizador = (
    <View style={styles.organizador}>
      <View style={[styles.avatarOrg, vertical('#C8F1EA', '#3FBFAE')]}>
        <Text style={styles.inicialesOrg}>{iniciales(evento.organizador.nombre)}</Text>
      </View>
      <View style={styles.flex}>
        <View style={styles.filaNombre}>
          <Text style={styles.nombreOrg}>{evento.organizador.nombre}</Text>
          <View style={[styles.verificado, vertical('#A8DC6C', '#5EA832')]}>
            <Icono nombre="check" tamano={9} color="#FFFFFF" grosor={3.4} />
          </View>
        </View>
        <Text style={styles.detalleOrg}>Organizador</Text>
      </View>
    </View>
  );

  const datos = (
    <View style={styles.datos}>
      <Dato icono="cal" etiqueta="Cuándo" degradado={['#FDE2E6', '#F2A3B0']}>
        <Text style={styles.valorDato}>{fechaYHorario(evento.fechaInicio, evento.fechaFin)}</Text>
      </Dato>
      <Dato icono="pin" etiqueta="Dónde" degradado={['#E3F7F1', '#7FCFB8']}>
        <Text style={styles.valorDato}>
          {evento.lugar.nombre} · {evento.lugar.direccion}, {evento.lugar.distrito}
        </Text>
      </Dato>
      <Dato icono="ticket" etiqueta="Precio referencial" degradado={['#EEF8E2', '#A9D97E']}>
        <Text style={styles.valorDato}>
          {precioReferencial(evento.precioReferencia)}{' '}
          <Text style={styles.valorSuave}>· se paga en el lugar</Text>
        </Text>
      </Dato>
    </View>
  );

  const mapa = (alto: number) => (
    <View style={[styles.mapa, { height: alto }]}>
      <MapaDecorativo
        style={StyleSheet.absoluteFill}
        costa={0.05}
        pines={[{ x: 0.56, y: 0.7, categoria: evento.categoria.nombre }]}
        yo={esMovil ? undefined : { x: 0.32, y: 0.75 }}
      />
      {transporte ? (
        <View style={styles.etiquetaMapa}>
          <Icono nombre="walk" tamano={12} color="#3A2E39" />
          <Text style={styles.textoEtiquetaMapa}>{transporte}</Text>
        </View>
      ) : null}
    </View>
  );

  const descripcion =
    esMovil && !verMas && evento.descripcion.length > 120
      ? `${evento.descripcion.slice(0, 118).trim()}… `
      : evento.descripcion;

  const aviso_ = aviso ? (
    limitePlan ? (
      <AlertaLimite mensaje={aviso} />
    ) : (
      <Alerta mensaje={aviso} />
    )
  ) : null;

  if (esMovil) {
    return (
      <View style={styles.flex}>
        <Fondo tono="rosa" />
        <ScrollView contentContainerStyle={styles.scrollMovil}>
          <View style={styles.zonaFoto}>
            <PortadaEvento
              imagenUrl={evento.imagenUrl}
              categoria={evento.categoria.nombre}
              style={StyleSheet.absoluteFill}
              tamanoIcono={60}
            />
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                fondoCss(
                  'linear-gradient(180deg, rgba(0,0,0,0.25), rgba(0,0,0,0) 35%, rgba(0,0,0,0) 70%, rgba(255,232,234,0.5))',
                ),
              ]}
            />
            <SafeAreaView edges={['top']} style={styles.barraFoto}>
              <BotonRedondo icono="back" etiqueta="Volver" onPress={volver} />
              <View style={styles.flex} />
              <BotonRedondo icono="share" etiqueta="Compartir" onPress={compartir} />
              <BotonFavorito eventoId={evento.id} tamano={42} onError={(m) => mostrarError(m)} />
            </SafeAreaView>
          </View>
          <View
            style={[
              styles.hoja,
              fondoCss('linear-gradient(180deg, rgba(255,250,250,0.97), rgba(255,248,246,0.95))'),
            ]}
          >
            {etiquetas}
            {titulo(25)}
            {organizador}
            {datos}
            <TituloSeccion texto="Sobre el evento" tamano={15} />
            <Text style={styles.descripcion}>
              {descripcion}
              {esMovil && !verMas && evento.descripcion.length > 120 ? (
                <Text style={styles.enlace} onPress={() => setVerMas(true)}>
                  Ver más
                </Text>
              ) : null}
            </Text>
            {evento.etiquetas.length > 0 ? (
              <View style={styles.filaEtiquetas}>
                {evento.etiquetas.map((etiqueta) => (
                  <Pressable
                    key={etiqueta}
                    style={styles.tag}
                    onPress={() => router.push({ pathname: '/buscar', params: { q: `#${etiqueta}` } })}
                  >
                    <Text style={styles.textoTag}>#{etiqueta}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            {mapa(96)}
            {aviso_}
          </View>
        </ScrollView>
        <SafeAreaView edges={['bottom']} style={[styles.barraAcciones, vidrio]}>
          <Button
            titulo="Cómo llegar"
            variante="secundario"
            iconoIzquierda="route"
            onPress={comoLlegar}
            style={styles.flex}
          />
          <View style={styles.flexMas}>
            <BotonPlan eventoId={evento.id} onError={mostrarError} />
          </View>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <Fondo
        tono="rosa"
        burbujas={[
          { tamano: 70, x: '95%', y: 560 },
          { tamano: 40, x: '1%', y: 620 },
        ]}
      />
      <ScrollView contentContainerStyle={styles.scrollWeb}>
        <View style={styles.contenedorWeb}>
          <Pressable onPress={volver} accessibilityRole="link" style={styles.migas}>
            <Text style={styles.enlaceMigas}>← Volver</Text>
            <Text style={styles.textoMigas}>
              · {evento.lugar.distrito} › {evento.categoria.nombre}
            </Text>
          </Pressable>
          <View style={styles.columnasWeb}>
            <View style={styles.flex}>
              <View style={styles.fotoWeb}>
                <PortadaEvento
                  imagenUrl={evento.imagenUrl}
                  categoria={evento.categoria.nombre}
                  style={StyleSheet.absoluteFill}
                  tamanoIcono={70}
                />
              </View>
              <View style={styles.dosColumnas}>
                <View style={[styles.caja, vidrio, styles.flexGrande]}>
                  <TituloSeccion texto="Sobre el evento" tamano={18} />
                  <Text style={styles.descripcionWeb}>{evento.descripcion}</Text>
                  {evento.etiquetas.length > 0 ? (
                    <View style={styles.filaEtiquetas}>
                      {evento.etiquetas.map((etiqueta) => (
                        <Pressable
                          key={etiqueta}
                          style={styles.tag}
                          onPress={() => router.push({ pathname: '/buscar', params: { q: `#${etiqueta}` } })}
                        >
                          <Text style={styles.textoTag}>#{etiqueta}</Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                  <View style={styles.separador} />
                  {organizador}
                </View>
                {parecidos.length > 0 ? (
                  <View style={styles.flex}>
                    <TituloSeccion texto="También te puede gustar" tamano={18} />
                    <View style={styles.listaParecidos}>
                      {parecidos.map((p) => (
                        <Pressable
                          key={p.id}
                          onPress={() => router.push(`/evento/${p.id}`)}
                          style={styles.parecido}
                        >
                          <PortadaEvento
                            imagenUrl={p.imagenUrl}
                            categoria={p.categoria.nombre}
                            style={styles.fotoParecido}
                            tamanoIcono={20}
                          />
                          <View style={styles.flex}>
                            <Insignia texto={p.categoria.nombre} chica />
                            <Text style={styles.tituloParecido} numberOfLines={1}>
                              {p.titulo}
                            </Text>
                            <Text style={styles.metaParecido}>
                              {fechaCorta(p.fechaInicio).replace(/ \w+$/, '')} ·{' '}
                              {horaCorta(p.fechaInicio)} · {p.lugar.distrito}
                            </Text>
                          </View>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                ) : null}
              </View>
            </View>
            <Aparecer visible retraso={120}>
            <View style={[styles.lateral, vidrio]}>
              {etiquetas}
              {titulo(32)}
              {datos}
              {aviso_}
              <View style={styles.botonesWeb}>
                <BotonPlan eventoId={evento.id} onError={mostrarError} />
                <View style={styles.fila}>
                  <Button
                    titulo="Cómo llegar"
                    variante="secundario"
                    iconoIzquierda="route"
                    onPress={comoLlegar}
                    style={styles.flex}
                  />
                  <BotonFavorito eventoId={evento.id} conTexto onError={(m) => mostrarError(m)} />
                </View>
              </View>
              {mapa(150)}
              <View style={styles.nota}>
                <Icono nombre="info" tamano={14} color="#9A8893" />
                <Text style={styles.textoNota}>
                  El precio es referencial. RunaGo no vende entradas.
                </Text>
              </View>
            </View>
            </Aparecer>
          </View>
        </View>
      </ScrollView>
      <CabeceraExplorador activa="buscar" />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  flexMas: { flex: 1.35 },
  flexGrande: { flex: 1.25 },
  fila: { flexDirection: 'row', gap: 9 },
  centrado: { textAlign: 'center' },
  estado: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 24,
    maxWidth: 440,
    width: '100%',
    alignSelf: 'center',
  },
  ilustracion: {
    width: 120,
    height: 120,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    boxShadow: '0px 18px 30px rgba(80, 100, 130, 0.18)',
  },
  textoCentrado: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: '#7A6874',
    textAlign: 'center',
  },
  scrollMovil: { paddingBottom: 100 },
  zonaFoto: { height: 282 },
  barraFoto: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 18,
  },
  botonRedondo: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  hoja: {
    marginTop: -50,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderTopWidth: 2,
    borderColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 18,
    gap: 11,
    boxShadow: '0px -10px 30px rgba(120, 60, 60, 0.12)',
    backgroundColor: '#FFF9F8',
  },
  filaEtiquetas: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  textoTag: { fontFamily: fonts.bold, fontSize: 11, color: '#7A6874' },
  organizador: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatarOrg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    boxShadow: '0px 3px 8px rgba(0,0,0,0.12)',
  },
  inicialesOrg: { fontFamily: fonts.extrabold, fontSize: 13, color: '#FFFFFF' },
  filaNombre: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  nombreOrg: { fontFamily: fonts.extrabold, fontSize: 13, color: '#3A2E39' },
  verificado: {
    width: 15,
    height: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detalleOrg: { fontFamily: fonts.semibold, fontSize: 11, color: '#7A6874' },
  datos: { gap: 7 },
  dato: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  cuadroDato: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  etiquetaDato: {
    fontFamily: fonts.extrabold,
    fontSize: 10,
    letterSpacing: 0.5,
    color: '#A495A0',
    textTransform: 'uppercase',
  },
  valorDato: { fontFamily: fonts.extrabold, fontSize: 13, color: '#3A2E39' },
  valorSuave: { fontFamily: fonts.semibold, fontSize: 11.5, color: '#7A6874' },
  descripcion: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 18, color: '#7A6874' },
  enlace: { fontFamily: fonts.extrabold, color: '#4E8A2A' },
  mapa: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    boxShadow: '0px 6px 14px rgba(190, 120, 130, 0.12)',
  },
  etiquetaMapa: {
    position: 'absolute',
    left: 8,
    top: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  textoEtiquetaMapa: { fontFamily: fonts.extrabold, fontSize: 10.5, color: '#3A2E39' },
  barraAcciones: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 14,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  scrollWeb: { paddingHorizontal: 56, paddingTop: 116, paddingBottom: 44 },
  contenedorWeb: { width: '100%', maxWidth: ANCHO_WEB, alignSelf: 'center', gap: 16 },
  migas: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  enlaceMigas: { fontFamily: fonts.extrabold, fontSize: 13, color: '#4E8A2A' },
  textoMigas: { fontFamily: fonts.bold, fontSize: 13, color: '#7A6874' },
  columnasWeb: { flexDirection: 'row', gap: 30, alignItems: 'flex-start' },
  fotoWeb: {
    height: 400,
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    boxShadow: '0px 18px 40px rgba(150, 80, 90, 0.2)',
  },
  dosColumnas: { flexDirection: 'row', gap: 22, marginTop: 22, alignItems: 'flex-start' },
  caja: { borderRadius: 24, paddingVertical: 20, paddingHorizontal: 22, gap: 12 },
  descripcionWeb: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 22, color: '#7A6874' },
  separador: { height: 1.5, backgroundColor: 'rgba(190,120,130,0.15)', marginVertical: 2 },
  listaParecidos: { gap: 9, marginTop: 10 },
  parecido: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 8,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.78)',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  fotoParecido: { width: 64, height: 64, borderRadius: 14, borderWidth: 2, borderColor: '#FFFFFF' },
  tituloParecido: { fontFamily: fonts.extrabold, fontSize: 13, color: '#3A2E39', marginTop: 4 },
  metaParecido: { fontFamily: fonts.semibold, fontSize: 11, color: '#7A6874', marginTop: 2 },
  lateral: { width: 420, borderRadius: 28, padding: 22, gap: 12 },
  botonesWeb: { gap: 9, marginTop: 4 },
  nota: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  textoNota: { fontFamily: fonts.semibold, fontSize: 11.5, color: '#7A6874' },
});
