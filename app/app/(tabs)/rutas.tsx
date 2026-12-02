import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import {
  Alerta,
  AvatarManzana,
  Brillo,
  Button,
  Cargando,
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
import { fonts, vertical, type NombreIcono } from '@/theme';
import type { PaginaRutas, RutaResumen, RutaSugerida } from '@/types';

type Seccion = 'cerca' | 'populares' | 'guardadas';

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
      <Button titulo="Reintentar" variante="contorno" iconoIzquierda="retry" onPress={onReintentar} />
    </View>
  );
}

function CercaDeTi({ onVerPopulares }: { onVerPopulares: () => void }) {
  const esMovil = useEsMovil();
  // En web las rutas van de dos en dos
  const anchoTarjeta = esMovil ? undefined : styles.tercio;
  const compacta = (i: number) => esMovil && i > 0;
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

  if (cargando) return <CargandoSeccion mensaje="Buscando rutas cerca de ti..." />;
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
        mensaje="Mira las rutas populares o vuelve a intentarlo desde otro lugar."
        boton="Ver rutas populares"
        onPress={onVerPopulares}
      />
    );
  }

  return (
    <View style={[styles.lista, !esMovil && styles.listaWeb]}>
      <Text style={[styles.nota, styles.anchoCompleto]}>
        Rutas armadas con eventos a 5 km o menos de ti, en los próximos 7 días.
      </Text>
      {rutas.map((ruta, i) => (
        <TarjetaRuta
          style={anchoTarjeta}
          indice={i}
          compacta={compacta(i)}
          key={`${ruta.nombre}-${i}`}
          nombre={ruta.nombre}
          motivo={ruta.motivo}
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
          onPress={() => router.push(`/ruta/sugerida/${i}`)}
        />
      ))}
    </View>
  );
}

function Populares() {
  const esMovil = useEsMovil();
  // En web las rutas van de dos en dos
  const anchoTarjeta = esMovil ? undefined : styles.tercio;
  const compacta = (i: number) => esMovil && i > 0;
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

  if (cargando) return <CargandoSeccion mensaje="Cargando rutas populares..." />;
  if (error && !datos) return <ErrorConReintento mensaje={error} onReintentar={reintentar} />;
  if (!datos || datos.rutas.length === 0) {
    return (
      <Estado
        icono="route"
        titulo="Todavía no hay rutas populares"
        mensaje="Vuelve pronto: aquí aparecerán las salidas armadas por RunaGo."
      />
    );
  }

  return (
    <View style={[styles.lista, !esMovil && styles.listaWeb]}>
      {error ? <Alerta mensaje={error} /> : null}
      {datos.rutas.map((ruta, i) => (
        <TarjetaRuta
          style={anchoTarjeta}
          indice={i}
          compacta={compacta(i)}
          key={ruta.id}
          nombre={ruta.nombre}
          subtitulo={ruta.descripcion}
          paradas={ruta.eventos}
          totalEventos={ruta.totalEventos}
          tipo={ruta.tipo}
          dias={ruta.dias}
          guardadas={ruta.guardadas}
          esGuardada={ruta.esGuardada}
          onPress={() => router.push(`/ruta/${ruta.id}`)}
        />
      ))}
      {datos.pagina < datos.totalPaginas ? (
        <Button
          titulo="Ver más rutas"
          variante="contorno"
          cargando={cargandoMas}
          onPress={verMas}
        />
      ) : null}
    </View>
  );
}

function Guardadas({ onVerPopulares }: { onVerPopulares: () => void }) {
  const esMovil = useEsMovil();
  // En web las rutas van de dos en dos
  const anchoTarjeta = esMovil ? undefined : styles.tercio;
  const compacta = (i: number) => esMovil && i > 0;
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
        mensaje="Abre una ruta popular y toca “Guardar ruta” para tenerla a mano."
        boton="Ver rutas populares"
        onPress={onVerPopulares}
      />
    );
  }

  return (
    <View style={[styles.lista, !esMovil && styles.listaWeb]}>
      {rutas.map((ruta, i) => (
        <TarjetaRuta
          style={anchoTarjeta}
          indice={i}
          compacta={compacta(i)}
          key={ruta.id}
          nombre={ruta.nombre}
          subtitulo={ruta.descripcion}
          paradas={ruta.eventos}
          totalEventos={ruta.totalEventos}
          tipo={ruta.tipo}
          dias={ruta.dias}
          guardadas={ruta.guardadas}
          esGuardada
          onPress={() => router.push(`/ruta/${ruta.id}`)}
        />
      ))}
    </View>
  );
}

export default function RutasScreen() {
  const esMovil = useEsMovil();
  const [seccion, setSeccion] = useState<Seccion>('cerca');

  const segmentado = (
    <Segmentado
      opciones={[
        { valor: 'cerca', etiqueta: 'Cerca de ti' },
        { valor: 'populares', etiqueta: 'Populares' },
        { valor: 'guardadas', etiqueta: 'Guardadas' },
      ]}
      valor={seccion}
      onCambiar={setSeccion}
      style={!esMovil && styles.segWeb}
    />
  );

  return (
    <Screen tono="lavanda" pestanas anchoMaximo={esMovil ? undefined : 1440} estiloContenido={esMovil ? styles.contenidoMovil : styles.contenidoWeb}>
      {esMovil ? (
        <>
          <View style={styles.cabecera}>
            <Titulo texto="Rutas para" acento="recorrer" color="lila" tamano={26} />
            <AvatarManzana tamano={42} onPress={() => router.push('/perfil')} />
          </View>
          <Text style={styles.intro}>Planes armados parada por parada, con cómo llegar en transporte.</Text>
          {segmentado}
        </>
      ) : (
        <View style={styles.cabeceraWeb}>
          <View style={styles.flex}>
            <Titulo texto="Rutas para" acento="recorrer" color="lila" tamano={44} />
            <Text style={styles.introWeb}>Planes armados parada por parada, con cómo llegar en transporte.</Text>
          </View>
          {segmentado}
        </View>
      )}

      {seccion === 'cerca' ? <CercaDeTi onVerPopulares={() => setSeccion('populares')} /> : null}
      {seccion === 'populares' ? <Populares /> : null}
      {seccion === 'guardadas' ? <Guardadas onVerPopulares={() => setSeccion('populares')} /> : null}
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
  segWeb: { width: 390 },
  nota: { fontFamily: fonts.semibold, fontSize: 12, color: '#7A6874' },
  lista: { gap: 10 },
  listaWeb: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
  tercio: { width: '31.9%' },
  anchoCompleto: { width: '100%' },
  estado: { minHeight: 300, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 24 },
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
  tituloEstado: { fontFamily: fonts.extrabold, fontSize: 21, color: '#3A2E39', textAlign: 'center' },
  textoEstado: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 20, color: '#7A6874', textAlign: 'center' },
});
