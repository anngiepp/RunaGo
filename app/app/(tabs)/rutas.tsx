import { ComponentProps, useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import {
  Alerta,
  Button,
  Cargando,
  PideSesion,
  Screen,
  Segmentado,
  TarjetaRuta,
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
import { colors, spacing, text } from '@/theme';
import type { PaginaRutas, RutaResumen, RutaSugerida } from '@/types';

type Seccion = 'cerca' | 'populares' | 'guardadas';

function Estado({
  icono,
  titulo,
  mensaje,
  boton,
  onPress,
}: {
  icono: ComponentProps<typeof Ionicons>['name'];
  titulo: string;
  mensaje?: string;
  boton?: string;
  onPress?: () => void;
}) {
  return (
    <View style={styles.estado}>
      <Ionicons name={icono} size={40} color={colors.primario} />
      <Text style={[text.subtitulo, styles.centro]}>{titulo}</Text>
      {mensaje ? <Text style={[text.cuerpo, styles.centroSuave]}>{mensaje}</Text> : null}
      {boton && onPress ? <Button titulo={boton} variante="contorno" onPress={onPress} /> : null}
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
      <Button titulo="Reintentar" variante="contorno" onPress={onReintentar} />
    </View>
  );
}

function CercaDeTi({ onVerPopulares }: { onVerPopulares: () => void }) {
  const esMovil = useEsMovil();
  // En web las rutas van de dos en dos
  const anchoTarjeta = esMovil ? undefined : styles.mitad;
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
        icono="location-outline"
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
        icono="map-outline"
        titulo="No hay eventos a 5 km de ti esta semana"
        mensaje="Mira las rutas populares o vuelve a intentarlo desde otro lugar."
        boton="Ver rutas populares"
        onPress={onVerPopulares}
      />
    );
  }

  return (
    <View style={[styles.lista, !esMovil && styles.listaWeb]}>
      <Text style={[text.cuerpoSm, styles.anchoCompleto]}>
        Rutas armadas con eventos a 5 km o menos de ti, en los próximos 7 días.
      </Text>
      {rutas.map((ruta, i) => (
        <TarjetaRuta
          style={anchoTarjeta}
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
  const anchoTarjeta = esMovil ? undefined : styles.mitad;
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
        icono="trail-sign-outline"
        titulo="Todavía no hay rutas populares"
        mensaje="Vuelve pronto: aquí aparecerán las salidas armadas por RunaGo."
      />
    );
  }

  return (
    <View style={[styles.lista, !esMovil && styles.listaWeb]}>
      {error ? <Alerta mensaje={error} /> : null}
      {datos.rutas.map((ruta) => (
        <TarjetaRuta
          style={anchoTarjeta}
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
  const anchoTarjeta = esMovil ? undefined : styles.mitad;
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
        icono="bookmark-outline"
        titulo="Aún no guardas rutas"
        mensaje="Abre una ruta popular y toca “Guardar ruta” para tenerla a mano."
        boton="Ver rutas populares"
        onPress={onVerPopulares}
      />
    );
  }

  return (
    <View style={[styles.lista, !esMovil && styles.listaWeb]}>
      {rutas.map((ruta) => (
        <TarjetaRuta
          style={anchoTarjeta}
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

  return (
    <Screen anchoMaximo={esMovil ? undefined : 1120}>
      <Text style={text.tituloXl}>
        Rutas para <Text style={text.acento}>salir</Text>
      </Text>
      <Text style={[text.cuerpo, styles.intro]}>
        Salidas de un día o de una semana, con el tiempo entre cada parada.
      </Text>

      <Segmentado
        opciones={[
          { valor: 'cerca', etiqueta: 'Cerca de ti', icono: 'navigate-outline' },
          { valor: 'populares', etiqueta: 'Populares', icono: 'flame-outline' },
          { valor: 'guardadas', etiqueta: 'Guardadas', icono: 'bookmark-outline' },
        ]}
        valor={seccion}
        onCambiar={setSeccion}
      />

      {seccion === 'cerca' ? <CercaDeTi onVerPopulares={() => setSeccion('populares')} /> : null}
      {seccion === 'populares' ? <Populares /> : null}
      {seccion === 'guardadas' ? (
        <Guardadas onVerPopulares={() => setSeccion('populares')} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {
    color: colors.textoSuave,
  },
  lista: {
    gap: spacing.md,
  },
  listaWeb: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  mitad: {
    width: '48.9%',
  },
  anchoCompleto: {
    width: '100%',
  },
  estado: {
    minHeight: 260,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  centro: {
    textAlign: 'center',
  },
  centroSuave: {
    textAlign: 'center',
    color: colors.textoSuave,
  },
});
