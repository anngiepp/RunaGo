import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import {
  Alerta,
  Avatar,
  Button,
  Cargando,
  Logo,
  MosaicoCategoria,
  Screen,
  TarjetaEvento,
  Titulo,
  TituloSeccion,
} from '@/components';
import { useAuth } from '@/context/AuthContext';
import { useEsMovil } from '@/hooks/useEsMovil';
import { motivoRecomendacion, primerNombre } from '@/lib/formato';
import { iconoDeInteres } from '@/lib/iconos';
import { listarCategorias, listarEventos, obtenerRecomendaciones } from '@/services/eventos';
import { colors, spacing, text } from '@/theme';
import type { Categoria, Evento, Recomendaciones } from '@/types';

const ANCHO_WEB = 1120;

// Los chips empiezan por los intereses del usuario, como en el diseño
function primeroMisIntereses(categorias: Categoria[], idsIntereses: string) {
  const mios = idsIntereses.split(',').map(Number);
  return [...categorias].sort((a, b) => Number(mios.includes(b.id)) - Number(mios.includes(a.id)));
}

export default function ExplorarScreen() {
  const { usuario } = useAuth();
  const idsIntereses = usuario?.intereses.map((interes) => interes.id).join(',') ?? '';
  const esMovil = useEsMovil();
  const { width } = useWindowDimensions();

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [categoriaId, setCategoriaId] = useState<number>();
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [total, setTotal] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [cargandoMas, setCargandoMas] = useState(false);
  const [error, setError] = useState('');
  const [errorFavorito, setErrorFavorito] = useState('');
  const [recomendados, setRecomendados] = useState<Recomendaciones>();

  const cargar = useCallback((categoria?: number) => {
    return listarEventos({ categoriaId: categoria })
      .then((datos) => {
        setEventos(datos.eventos);
        setPagina(datos.pagina);
        setTotalPaginas(datos.totalPaginas);
        setTotal(datos.total);
        setError('');
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setCargando(false));
  }, []);

  useEffect(() => {
    cargar();
    // Si fallan las categorías, igual se ven los eventos (solo sin chips)
    listarCategorias()
      .then((lista) => setCategorias(primeroMisIntereses(lista, idsIntereses)))
      .catch(() => setCategorias([]));
    // Si fallan las recomendaciones, la sección simplemente no aparece
    obtenerRecomendaciones()
      .then(setRecomendados)
      .catch(() => setRecomendados(undefined));
  }, [cargar, idsIntereses]);

  function elegirCategoria(id?: number) {
    setCategoriaId(id);
    setEventos([]);
    setCargando(true);
    cargar(id);
  }

  function reintentar() {
    setCargando(true);
    cargar(categoriaId);
  }

  async function verMas() {
    setCargandoMas(true);
    try {
      const datos = await listarEventos({ categoriaId, pagina: pagina + 1 });
      setEventos((actuales) => [...actuales, ...datos.eventos]);
      setPagina(datos.pagina);
      setTotalPaginas(datos.totalPaginas);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos cargar más eventos');
    } finally {
      setCargandoMas(false);
    }
  }

  // En web las tarjetas van en 2 o 3 columnas
  const columnas = esMovil ? 1 : width >= 1080 ? 3 : 2;
  const anchoContenido = Math.min(width, ANCHO_WEB) - spacing.md * 2;
  const anchoTarjeta = (anchoContenido - spacing.md * (columnas - 1)) / columnas;
  const categoriaElegida = categorias.find((categoria) => categoria.id === categoriaId);

  return (
    <Screen anchoMaximo={esMovil ? undefined : ANCHO_WEB}>
      {esMovil ? (
        <View style={styles.cabecera}>
          <Logo tamano={24} />
          <Avatar onPress={() => router.push('/perfil')} />
        </View>
      ) : null}
      <View style={styles.saludo}>
        <View style={styles.punto} />
        <Text style={styles.hola}>Hola, {primerNombre(usuario?.nombre ?? '')}</Text>
      </View>
      <View>
        <Titulo texto="¿Qué hacemos" acento="hoy?" colorAcento={colors.rojo} tamano="xl" />
        <Text style={[text.cuerpo, styles.suave]}>
          Suelta el celu un rato. Esto pasa cerca de ti.
        </Text>
      </View>

      {categorias.length > 0 ? (
        // En celular los chips se deslizan; en web bajan a otra línea para que se vean todos
        <ScrollView
          horizontal={esMovil}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.chips, !esMovil && styles.chipsWeb]}
          style={esMovil && styles.filaChips}
        >
          <MosaicoCategoria
            etiqueta="Todos"
            icono="sparkles-outline"
            seleccionado={!categoriaId}
            onPress={() => elegirCategoria(undefined)}
          />
          {categorias.map((categoria) => (
            <MosaicoCategoria
              key={categoria.id}
              etiqueta={categoria.nombre}
              icono={iconoDeInteres(categoria.nombre)}
              seleccionado={categoria.id === categoriaId}
              onPress={() => elegirCategoria(categoria.id)}
            />
          ))}
        </ScrollView>
      ) : null}

      {errorFavorito ? <Alerta mensaje={errorFavorito} /> : null}

      {!categoriaId && recomendados && recomendados.eventos.length > 0 ? (
        <View style={styles.seccion}>
          <TituloSeccion
            texto={
              recomendados.fuente === 'intereses' ? 'Recomendados para ti' : 'Populares en RunaGo'
            }
          />
          {recomendados.fuente === 'intereses' && usuario?.intereses.length ? (
            <Text style={[text.cuerpoSm, styles.sangria]}>
              Según tus intereses: {usuario.intereses.map((interes) => interes.nombre).join(', ')}
            </Text>
          ) : null}
          {recomendados.fuente === 'populares' ? (
            <Text style={text.cuerpoSm}>
              Aún no hay eventos de tus intereses, así que te mostramos los más guardados.
            </Text>
          ) : null}
          <ScrollView
            horizontal={esMovil}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={esMovil ? styles.carrusel : styles.grilla}
            style={esMovil && styles.filaChips}
          >
            {recomendados.eventos.slice(0, esMovil ? 10 : columnas).map((evento) => (
              <TarjetaEvento
                key={evento.id}
                evento={evento}
                motivo={motivoRecomendacion(evento)}
                style={{ width: esMovil ? 260 : anchoTarjeta }}
                onPress={() => router.push(`/evento/${evento.id}`)}
                onErrorFavorito={setErrorFavorito}
              />
            ))}
          </ScrollView>
        </View>
      ) : null}

      <TituloSeccion
        texto={categoriaElegida ? categoriaElegida.nombre : 'Próximos eventos'}
        derecha={
          !cargando && !error ? (
            <Text style={text.cuerpoSm}>
              {total} {total === 1 ? 'evento' : 'eventos'}
            </Text>
          ) : null
        }
      />

      {cargando ? (
        <View style={styles.estado}>
          <Cargando mensaje="Buscando eventos..." />
        </View>
      ) : error && eventos.length === 0 ? (
        <View style={styles.estado}>
          <Alerta mensaje={error} />
          <Button titulo="Reintentar" variante="contorno" onPress={reintentar} />
        </View>
      ) : eventos.length === 0 ? (
        <View style={[styles.estado, styles.vacio]}>
          <Ionicons name="calendar-clear-outline" size={40} color={colors.primario} />
          <Text style={text.subtitulo}>No hay eventos próximos aquí</Text>
          <Text style={[text.cuerpo, styles.centro]}>
            Prueba con otra categoría o vuelve más tarde.
          </Text>
          {categoriaId ? (
            <Button
              titulo="Ver todos los eventos"
              variante="contorno"
              onPress={() => elegirCategoria(undefined)}
            />
          ) : null}
        </View>
      ) : (
        <>
          <View style={styles.grilla}>
            {eventos.map((evento) => (
              <TarjetaEvento
                key={evento.id}
                evento={evento}
                compacta={esMovil}
                style={{ width: esMovil ? '100%' : anchoTarjeta }}
                onPress={() => router.push(`/evento/${evento.id}`)}
                onErrorFavorito={setErrorFavorito}
              />
            ))}
          </View>
          {error ? <Alerta mensaje={error} /> : null}
          {pagina < totalPaginas ? (
            <Button
              titulo="Ver más eventos"
              variante="contorno"
              cargando={cargandoMas}
              onPress={verMas}
              style={styles.verMas}
            />
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  suave: {
    color: colors.textoMedio,
    marginTop: 4,
  },
  sangria: {
    marginLeft: 22,
    marginTop: -4,
  },
  saludo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  punto: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.verde,
  },
  hola: {
    ...text.cuerpo,
    fontFamily: 'Nunito_800ExtraBold',
    color: colors.primario,
  },
  filaChips: {
    marginHorizontal: -spacing.md,
    flexGrow: 0,
  },
  chips: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  chipsWeb: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 0,
    rowGap: spacing.md,
  },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  estado: {
    minHeight: 220,
    justifyContent: 'center',
    gap: spacing.md,
  },
  vacio: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  centro: {
    textAlign: 'center',
    color: colors.textoSuave,
  },
  grilla: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  seccion: {
    gap: spacing.sm + 2,
    marginTop: spacing.sm,
  },
  carrusel: {
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  verMas: {
    alignSelf: 'center',
    minWidth: 220,
  },
});
