import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import {
  Alerta,
  AvatarManzana,
  Brillo,
  Button,
  Cargando,
  Chip,
  Icono,
  PideSesion,
  Screen,
  Segmentado,
  TarjetaRuta,
  Titulo,
} from '@/components';
import { useEsMovil } from '@/hooks/useEsMovil';
import { ApiError } from '@/lib/api';
import { ErrorUbicacion, obtenerUbicacion } from '@/lib/ubicacion';
import {
  listarGuardadas,
  listarPopulares,
  listarSugeridas,
  recordarSugeridas,
} from '@/services/rutas';
import { fonts, vertical, vidrio, type NombreIcono } from '@/theme';
import type { PaginaRutas, RutaResumen, RutaSugerida, TipoRuta } from '@/types';

type Seccion = 'paraTi' | 'organizadores' | 'guardadas';

function Estado({
  icono,
  titulo,
  mensaje,
  boton,
  onPress,
}: {
  icono: NombreIcono;
  titulo: string;
  mensaje?: string;
  boton?: string;
  onPress?: () => void;
}) {
  return (
    <View style={styles.estado}>
      <View style={[styles.ilustracion, vertical('#EFE6FD', '#C9ADF5')]}>
        <Brillo />
        <Icono nombre={icono} tamano={54} color="#3A2E39" grosor={1.8} />
      </View>
      <Text style={styles.tituloEstado}>{titulo}</Text>
      {mensaje ? <Text style={styles.textoEstado}>{mensaje}</Text> : null}
      {boton && onPress ? <Button titulo={boton} onPress={onPress} /> : null}
    </View>
  );
}

function CargandoSeccion({ mensaje }: { mensaje: string }) {
  return (
    <View style={styles.estado}>
      <Cargando mensaje={mensaje} />
    </View>
  );
}

function ErrorConReintento({
  mensaje,
  onReintentar,
}: {
  mensaje: string;
  onReintentar: () => void;
}) {
  return (
    <View style={styles.estado}>
      <Alerta mensaje={mensaje} />
      <Button
        titulo="Reintentar"
        variante="contorno"
        iconoIzquierda="retry"
        onPress={onReintentar}
      />
    </View>
  );
}

type Duracion = 'todas' | TipoRuta;

const explicaciones: Record<
  Seccion,
  { icono: NombreIcono; titulo: string; texto: string; fondo: [string, string] }
> = {
  paraTi: {
    icono: 'spark',
    titulo: 'Armadas por RunaGo para ti',
    texto:
      'Nuestro algoritmo junta eventos de tus intereses que están a 5 km o menos, en los próximos 7 días. Cambian cada día.',
    fondo: ['#F3ECFF', '#C9ADF5'],
  },
  organizadores: {
    icono: 'mega',
    titulo: 'Creadas por organizadores',
    texto: 'Recorridos que arman los organizadores para que vivas sus eventos uno tras otro.',
    fondo: ['#E3F1FB', '#A9D4F0'],
  },
  guardadas: {
    icono: 'plan',
    titulo: 'Tus rutas guardadas',
    texto: 'Las rutas que guardaste para hacerlas cuando quieras.',
    fondo: ['#FDE8EE', '#F2B3C4'],
  },
};

const grupos: { tipo: TipoRuta; titulo: string; nota: string; icono: NombreIcono }[] = [
  { tipo: 'UN_DIA', titulo: 'Para un día', nota: 'Todas las paradas el mismo día.', icono: 'sun' },
  {
    tipo: 'SEMANA',
    titulo: 'Para la semana',
    nota: 'Paradas repartidas en varios días, hasta 7.',
    icono: 'week',
  },
];

function Explicacion({ seccion }: { seccion: Seccion }) {
  const { icono, titulo, texto, fondo } = explicaciones[seccion];
  return (
    <View style={[styles.explicacion, vidrio]}>
      <View style={[styles.orbe, vertical(fondo[0], fondo[1])]}>
        <Brillo redondo />
        <Icono nombre={icono} tamano={20} color="#3A2E39" grosor={2.2} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.tituloExplicacion}>{titulo}</Text>
        <Text style={styles.textoExplicacion}>{texto}</Text>
      </View>
    </View>
  );
}

// Separa las rutas en "Para un día" y "Para la semana" (o muestra solo la duración elegida)
function PorDuracion<T extends { tipo: TipoRuta }>({
  rutas,
  duracion,
  render,
}: {
  rutas: T[];
  duracion: Duracion;
  render: (ruta: T, i: number) => ReactNode;
}) {
  const esMovil = useEsMovil();
  const visibles = grupos
    .filter((grupo) => duracion === 'todas' || duracion === grupo.tipo)
    .map((grupo) => ({ ...grupo, rutas: rutas.filter((ruta) => ruta.tipo === grupo.tipo) }))
    .filter((grupo) => grupo.rutas.length > 0);

  if (visibles.length === 0) {
    return (
      <Text style={styles.sinRutas}>
        {duracion === 'UN_DIA'
          ? 'Por ahora no hay rutas de un día aquí.'
          : 'Por ahora no hay rutas de la semana aquí.'}
      </Text>
    );
  }

  return visibles.map((grupo) => (
    <View key={grupo.tipo} style={styles.grupo}>
      <View style={styles.cabeceraGrupo}>
        <Icono nombre={grupo.icono} tamano={18} color="#7350B8" grosor={2.3} />
        <Text style={styles.tituloGrupo}>{grupo.titulo}</Text>
        <View style={styles.conteo}>
          <Text style={styles.textoConteo}>{grupo.rutas.length}</Text>
        </View>
        <Text style={styles.notaGrupo}>{grupo.nota}</Text>
      </View>
      <View style={[styles.lista, !esMovil && styles.listaWeb]}>{grupo.rutas.map(render)}</View>
    </View>
  ));
}

function CercaDeTi({
  duracion,
  onVerOrganizadores,
}: {
  duracion: Duracion;
  onVerOrganizadores: () => void;
}) {
  const esMovil = useEsMovil();
  const [rutas, setRutas] = useState<RutaSugerida[]>([]);
  const [cargando, setCargando] = useState(true);
  const [sinPermiso, setSinPermiso] = useState('');
  const [error, setError] = useState('');

  const cargar = useCallback(() => {
    return obtenerUbicacion()
      .then((ubicacion) => listarSugeridas(ubicacion.latitud, ubicacion.longitud))
      .then((lista) => {
        recordarSugeridas(lista);
        setRutas(lista);
        setSinPermiso('');
        setError('');
      })
      .catch((e: Error) => {
        if (e instanceof ErrorUbicacion) setSinPermiso(e.message);
        else setError(e.message);
      })
      .finally(() => setCargando(false));
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  function reintentar() {
    setCargando(true);
    setSinPermiso('');
    setError('');
    cargar();
  }

  if (cargando) return <CargandoSeccion mensaje="Armando rutas para ti..." />;
  if (sinPermiso) {
    return (
      <Estado
        icono="locate"
        titulo={sinPermiso}
        mensaje="Usamos tu ubicación solo para armar rutas con eventos a 5 km o menos. No la guardamos."
        boton="Reintentar"
        onPress={reintentar}
      />
    );
  }
  if (error) return <ErrorConReintento mensaje={error} onReintentar={reintentar} />;
  if (rutas.length === 0) {
    return (
      <Estado
        icono="map"
        titulo="No hay eventos a 5 km de ti esta semana"
        mensaje="Mira las rutas de los organizadores o vuelve a intentarlo desde otro lugar."
        boton="Ver rutas de organizadores"
        onPress={onVerOrganizadores}
      />
    );
  }

  return (
    <PorDuracion
      rutas={rutas.map((ruta, indice) => ({ ...ruta, indice }))}
      duracion={duracion}
      render={(ruta, i) => (
        <TarjetaRuta
          style={esMovil ? undefined : styles.tercio}
          indice={i}
          compacta={esMovil && i > 0}
          key={`${ruta.nombre}-${ruta.indice}`}
          nombre={ruta.nombre}
          motivo={ruta.motivo}
          creadaPor="Hecha para ti"
          subtitulo={
            ruta.totalEventos === 1
              ? 'Un evento cerca de ti.'
              : `${ruta.totalEventos} eventos cerca de ti, en orden de fecha y hora.`
          }
          paradas={ruta.eventos.map((evento) => ({
            id: evento.id,
            titulo: evento.titulo,
            fechaInicio: evento.fechaInicio,
            distrito: evento.lugar.distrito,
            categoria: evento.categoria,
            imagenUrl: evento.imagenUrl,
          }))}
          totalEventos={ruta.totalEventos}
          tipo={ruta.tipo}
          dias={ruta.dias}
          minutosTotales={ruta.minutosTotales}
          onPress={() => router.push(`/ruta/sugerida/${ruta.indice}`)}
        />
      )}
    />
  );
}

function TarjetaDeRuta({
  ruta,
  i,
  esGuardada,
}: {
  ruta: RutaResumen;
  i: number;
  esGuardada?: boolean;
}) {
  const esMovil = useEsMovil();
  return (
    <TarjetaRuta
      style={esMovil ? undefined : styles.tercio}
      indice={i}
      compacta={esMovil && i > 0}
      nombre={ruta.nombre}
      subtitulo={ruta.descripcion}
      creadaPor={ruta.organizador?.nombre ?? 'RunaGo'}
      deOrganizador={Boolean(ruta.organizador)}
      paradas={ruta.eventos}
      totalEventos={ruta.totalEventos}
      tipo={ruta.tipo}
      dias={ruta.dias}
      guardadas={ruta.guardadas}
      esGuardada={esGuardada ?? ruta.esGuardada}
      onPress={() => router.push(`/ruta/${ruta.id}`)}
    />
  );
}

function DeOrganizadores({ duracion }: { duracion: Duracion }) {
  const [datos, setDatos] = useState<PaginaRutas>();
  const [cargando, setCargando] = useState(true);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [error, setError] = useState('');

  const cargar = useCallback(() => {
    return listarPopulares()
      .then((pagina) => {
        setDatos(pagina);
        setError('');
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setCargando(false));
  }, []);

  // Se recarga al volver, por si se guardó una ruta en el detalle
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  async function verMas() {
    if (!datos) return;
    setCargandoMas(true);
    try {
      const siguiente = await listarPopulares(datos.pagina + 1);
      setDatos({ ...siguiente, rutas: [...datos.rutas, ...siguiente.rutas] });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos cargar más rutas');
    } finally {
      setCargandoMas(false);
    }
  }

  function reintentar() {
    setCargando(true);
    cargar();
  }

  if (cargando) return <CargandoSeccion mensaje="Cargando rutas de organizadores..." />;
  if (error && !datos) return <ErrorConReintento mensaje={error} onReintentar={reintentar} />;
  if (!datos || datos.rutas.length === 0) {
    return (
      <Estado
        icono="route"
        titulo="Todavía no hay rutas de organizadores"
        mensaje="Vuelve pronto: aquí aparecerán los recorridos que arman los organizadores."
      />
    );
  }

  return (
    <>
      {error ? <Alerta mensaje={error} /> : null}
      <PorDuracion
        rutas={datos.rutas}
        duracion={duracion}
        render={(ruta, i) => <TarjetaDeRuta key={ruta.id} ruta={ruta} i={i} />}
      />
      {datos.pagina < datos.totalPaginas ? (
        <Button
          titulo="Ver más rutas"
          variante="contorno"
          cargando={cargandoMas}
          onPress={verMas}
        />
      ) : null}
    </>
  );
}

function Guardadas({
  duracion,
  onVerOrganizadores,
}: {
  duracion: Duracion;
  onVerOrganizadores: () => void;
}) {
  const [rutas, setRutas] = useState<RutaResumen[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [sinSesion, setSinSesion] = useState(false);

  const cargar = useCallback(() => {
    return listarGuardadas()
      .then((lista) => {
        setRutas(lista);
        setError('');
      })
      .catch((e: Error) => {
        setSinSesion(e instanceof ApiError && e.status === 401);
        setError(e.message);
      })
      .finally(() => setCargando(false));
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  function reintentar() {
    setCargando(true);
    cargar();
  }

  if (cargando) return <CargandoSeccion mensaje="Cargando tus rutas..." />;
  if (sinSesion) return <PideSesion />;
  if (error) return <ErrorConReintento mensaje={error} onReintentar={reintentar} />;
  if (rutas.length === 0) {
    return (
      <Estado
        icono="route"
        titulo="Aún no guardas rutas"
        mensaje="Abre una ruta de un organizador y toca “Guardar ruta” para tenerla a mano."
        boton="Ver rutas de organizadores"
        onPress={onVerOrganizadores}
      />
    );
  }

  return (
    <PorDuracion
      rutas={rutas}
      duracion={duracion}
      render={(ruta, i) => <TarjetaDeRuta key={ruta.id} ruta={ruta} i={i} esGuardada />}
    />
  );
}

export default function RutasScreen() {
  const esMovil = useEsMovil();
  const [seccion, setSeccion] = useState<Seccion>('paraTi');
  const [duracion, setDuracion] = useState<Duracion>('todas');
  const verOrganizadores = () => setSeccion('organizadores');

  const segmentado = (
    <Segmentado
      opciones={[
        { valor: 'paraTi', etiqueta: 'Para ti' },
        { valor: 'organizadores', etiqueta: esMovil ? 'Organizadores' : 'De organizadores' },
        { valor: 'guardadas', etiqueta: 'Guardadas' },
      ]}
      valor={seccion}
      onCambiar={setSeccion}
      style={!esMovil && styles.segWeb}
    />
  );

  const filtros = (
    <View style={styles.filtros}>
      <Chip
        quitar={false}
        etiqueta="Todas"
        seleccionado={duracion === 'todas'}
        onPress={() => setDuracion('todas')}
      />
      <Chip
        quitar={false}
        etiqueta="De un día"
        seleccionado={duracion === 'UN_DIA'}
        onPress={() => setDuracion('UN_DIA')}
      />
      <Chip
        quitar={false}
        etiqueta="De la semana"
        seleccionado={duracion === 'SEMANA'}
        onPress={() => setDuracion('SEMANA')}
      />
    </View>
  );

  return (
    <Screen
      tono="lavanda"
      pestanas
      anchoMaximo={esMovil ? undefined : 1440}
      estiloContenido={esMovil ? styles.contenidoMovil : styles.contenidoWeb}
    >
      {esMovil ? (
        <>
          <View style={styles.cabecera}>
            <Titulo texto="Rutas para" acento="recorrer" color="lila" tamano={26} />
            <AvatarManzana tamano={42} onPress={() => router.push('/perfil')} />
          </View>
          <Text style={styles.intro}>
            Planes armados parada por parada, con cómo llegar en transporte.
          </Text>
          {segmentado}
          <Explicacion seccion={seccion} />
          {filtros}
        </>
      ) : (
        <>
          <View style={styles.cabeceraWeb}>
            <View style={styles.flex}>
              <Titulo texto="Rutas para" acento="recorrer" color="lila" tamano={44} />
              <Text style={styles.introWeb}>
                Planes armados parada por parada, con cómo llegar en transporte.
              </Text>
            </View>
            {segmentado}
          </View>
          <View style={styles.barraWeb}>
            <View style={styles.flex}>
              <Explicacion seccion={seccion} />
            </View>
            {filtros}
          </View>
        </>
      )}

      {seccion === 'paraTi' ? (
        <CercaDeTi duracion={duracion} onVerOrganizadores={verOrganizadores} />
      ) : null}
      {seccion === 'organizadores' ? <DeOrganizadores duracion={duracion} /> : null}
      {seccion === 'guardadas' ? (
        <Guardadas duracion={duracion} onVerOrganizadores={verOrganizadores} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  contenidoMovil: { paddingHorizontal: 18, paddingTop: 18, gap: 12 },
  contenidoWeb: { paddingHorizontal: 56, paddingBottom: 40, gap: 22 },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cabeceraWeb: { flexDirection: 'row', alignItems: 'flex-end', gap: 20 },
  intro: { fontFamily: fonts.semibold, fontSize: 12.5, color: '#7A6874', marginTop: -6 },
  introWeb: { fontFamily: fonts.semibold, fontSize: 15, color: '#7A6874', marginTop: 6 },
  segWeb: { width: 450 },
  barraWeb: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  explicacion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 22,
  },
  orbe: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  tituloExplicacion: { fontFamily: fonts.extrabold, fontSize: 14.5, color: '#3A2E39' },
  textoExplicacion: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    lineHeight: 18,
    color: '#7A6874',
    marginTop: 2,
  },
  filtros: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  grupo: { gap: 12 },
  cabeceraGrupo: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  tituloGrupo: { fontFamily: fonts.extrabold, fontSize: 18, color: '#3A2E39' },
  conteo: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    paddingHorizontal: 7,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3ECFF',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  textoConteo: { fontFamily: fonts.extrabold, fontSize: 12, color: '#4B2F86' },
  notaGrupo: { fontFamily: fonts.semibold, fontSize: 12.5, color: '#9A8893' },
  sinRutas: {
    fontFamily: fonts.semibold,
    fontSize: 13.5,
    color: '#7A6874',
    textAlign: 'center',
    paddingVertical: 40,
  },
  lista: { gap: 10 },
  listaWeb: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
  tercio: { width: '31.9%' },
  estado: {
    minHeight: 300,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 24,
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
    boxShadow: '0px 18px 30px rgba(80, 100, 130, 0.18), inset 0px -8px 14px rgba(0,0,0,0.06)',
    marginBottom: 8,
  },
  tituloEstado: {
    fontFamily: fonts.extrabold,
    fontSize: 21,
    color: '#3A2E39',
    textAlign: 'center',
  },
  textoEstado: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: '#7A6874',
    textAlign: 'center',
  },
});
