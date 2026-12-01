import { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import {
  Alerta,
  Avatar,
  Card,
  Button,
  Cargando,
  Chip,
  Input,
  MapaEventos,
  Screen,
  Segmentado,
  TarjetaEvento,
  Titulo,
} from '@/components';
import { useEsMovil } from '@/hooks/useEsMovil';
import { useRetrasado } from '@/hooks/useRetrasado';
import { fechaCorta } from '@/lib/formato';
import { proximosDias, rangoDeFecha, type FiltroFecha } from '@/lib/fechasBusqueda';
import { iconoDeInteres } from '@/lib/iconos';
import { buscarEventos, listarCategorias, listarDistritos } from '@/services/eventos';
import { colors, spacing, text } from '@/theme';
import type { Categoria, Evento } from '@/types';

const ANCHO_WEB = 1320;
const ANCHO_FILTROS = 300;
const DIAS_PARA_ELEGIR = 14;

const opcionesFecha: { valor: FiltroFecha; etiqueta: string }[] = [
  { valor: 'todas', etiqueta: 'Cualquier fecha' },
  { valor: 'hoy', etiqueta: 'Hoy' },
  { valor: 'finde', etiqueta: 'Este fin de semana' },
  { valor: 'dia', etiqueta: 'Elegir fecha' },
];

// En celular los chips se deslizan; en web bajan a otra línea
function FilaChips({ children }: { children: React.ReactNode }) {
  const esMovil = useEsMovil();
  return (
    <ScrollView
      horizontal={esMovil}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.chips, !esMovil && styles.chipsWeb]}
      style={esMovil && styles.filaChips}
    >
      {children}
    </ScrollView>
  );
}

export default function BuscarScreen() {
  const esMovil = useEsMovil();
  const { width } = useWindowDimensions();

  const [texto, setTexto] = useState('');
  const [categoriaId, setCategoriaId] = useState<number>();
  const [distrito, setDistrito] = useState<string>();
  const [filtroFecha, setFiltroFecha] = useState<FiltroFecha>('todas');
  const [dia, setDia] = useState<string>();
  const [vista, setVista] = useState<'lista' | 'mapa'>('lista');

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [distritos, setDistritos] = useState<string[]>([]);
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [errorFavorito, setErrorFavorito] = useState('');
  const [intento, setIntento] = useState(0);

  const textoBuscado = useRetrasado(texto.trim());
  // Está cargando mientras la última respuesta no sea de los filtros actuales
  const clave = JSON.stringify([textoBuscado, categoriaId, distrito, filtroFecha, dia, intento]);
  const [claveResuelta, setClaveResuelta] = useState('');
  const cargando = clave !== claveResuelta;

  useEffect(() => {
    listarCategorias()
      .then(setCategorias)
      .catch(() => setCategorias([]));
    listarDistritos()
      .then(setDistritos)
      .catch(() => setDistritos([]));
  }, []);

  useEffect(() => {
    // Si cambian los filtros antes de que responda, esa respuesta ya no sirve
    let vigente = true;
    buscarEventos({
      texto: textoBuscado,
      categoriaId,
      distrito,
      rango: rangoDeFecha(filtroFecha, dia),
    })
      .then((datos) => {
        if (!vigente) return;
        setEventos(datos.eventos);
        setTotal(datos.total);
        setError('');
      })
      .catch((e: Error) => {
        if (!vigente) return;
        setEventos([]);
        setError(e.message);
      })
      .finally(() => {
        if (vigente) setClaveResuelta(clave);
      });
    return () => {
      vigente = false;
    };
  }, [clave, textoBuscado, categoriaId, distrito, filtroFecha, dia]);

  const hayFiltros = Boolean(texto.trim() || categoriaId || distrito || filtroFecha !== 'todas');

  function limpiarFiltros() {
    setTexto('');
    setCategoriaId(undefined);
    setDistrito(undefined);
    setFiltroFecha('todas');
    setDia(undefined);
  }

  function elegirFecha(valor: FiltroFecha) {
    setFiltroFecha(valor);
    // Al elegir "Elegir fecha" se marca hoy para que la búsqueda tenga un día
    setDia(valor === 'dia' ? (dia ?? proximosDias(1)[0]) : undefined);
  }

  const columnas = esMovil ? 1 : width >= 1080 ? 3 : 2;
  const anchoContenido =
    Math.min(width, ANCHO_WEB) - spacing.md * 2 - (esMovil ? 0 : ANCHO_FILTROS + spacing.lg);
  const anchoTarjeta = (anchoContenido - spacing.md * (columnas - 1)) / columnas;
  const verDetalle = (id: number) => router.push(`/evento/${id}`);
  // En Android el mapa todavía no existe: debajo del aviso va la lista
  const mostrarLista = vista === 'lista' || Platform.OS !== 'web';

  const buscador = (
    <Input
      etiqueta="¿Qué buscas?"
      sinEtiqueta
      icono="search-outline"
      placeholder="Jazz, feria, taller..."
      value={texto}
      onChangeText={setTexto}
      returnKeyType="search"
      autoCorrect={false}
    />
  );

  const filtros = (
    <>
      {categorias.length > 0 ? (
        <View style={styles.grupo}>
          <Text style={text.etiqueta}>Categoría</Text>
          <FilaChips>
            <Chip
              etiqueta="Todas"
              seleccionado={!categoriaId}
              onPress={() => setCategoriaId(undefined)}
            />
            {categorias.map((categoria) => (
              <Chip
                key={categoria.id}
                etiqueta={categoria.nombre}
                icono={iconoDeInteres(categoria.nombre)}
                seleccionado={categoria.id === categoriaId}
                onPress={() => setCategoriaId(categoria.id)}
              />
            ))}
          </FilaChips>
        </View>
      ) : null}

      {distritos.length > 0 ? (
        <View style={styles.grupo}>
          <Text style={text.etiqueta}>Distrito</Text>
          <FilaChips>
            <Chip
              etiqueta="Todos"
              seleccionado={!distrito}
              onPress={() => setDistrito(undefined)}
            />
            {distritos.map((nombre) => (
              <Chip
                key={nombre}
                etiqueta={nombre}
                seleccionado={nombre === distrito}
                onPress={() => setDistrito(nombre)}
              />
            ))}
          </FilaChips>
        </View>
      ) : null}

      <View style={styles.grupo}>
        <Text style={text.etiqueta}>Fecha</Text>
        <FilaChips>
          {opcionesFecha.map((opcion) => (
            <Chip
              key={opcion.valor}
              etiqueta={opcion.etiqueta}
              icono={opcion.valor === 'dia' ? 'calendar-outline' : undefined}
              seleccionado={opcion.valor === filtroFecha}
              onPress={() => elegirFecha(opcion.valor)}
            />
          ))}
        </FilaChips>
        {filtroFecha === 'dia' ? (
          <FilaChips>
            {proximosDias(DIAS_PARA_ELEGIR).map((opcion) => (
              <Chip
                key={opcion}
                etiqueta={fechaCorta(`${opcion}T12:00:00-05:00`)}
                seleccionado={opcion === dia}
                onPress={() => setDia(opcion)}
              />
            ))}
          </FilaChips>
        ) : null}
      </View>
    </>
  );

  const resumen = (
    <View style={styles.resumen}>
      <Text style={text.cuerpoSm}>
        {cargando ? 'Buscando...' : `${total} ${total === 1 ? 'evento' : 'eventos'}`}
        {!cargando && total > eventos.length ? ` · se muestran los ${eventos.length} primeros` : ''}
      </Text>
      {hayFiltros ? (
        <Button titulo="Limpiar filtros" variante="texto" onPress={limpiarFiltros} />
      ) : null}
    </View>
  );

  const segmentado = (
    <Segmentado
      opciones={[
        { valor: 'lista', etiqueta: 'Lista', icono: 'list-outline' },
        { valor: 'mapa', etiqueta: 'Mapa', icono: 'map-outline' },
      ]}
      valor={vista}
      onCambiar={setVista}
    />
  );

  const resultados = (
    <>
      {errorFavorito ? <Alerta mensaje={errorFavorito} /> : null}
      {vista === 'mapa' && !error ? (
        <MapaEventos eventos={eventos} onVerDetalle={verDetalle} />
      ) : null}

      {cargando && eventos.length === 0 ? (
        <View style={styles.estado}>
          <Cargando mensaje="Buscando eventos..." />
        </View>
      ) : error ? (
        <View style={styles.estado}>
          <Alerta mensaje={error} />
          <Button
            titulo="Reintentar"
            variante="contorno"
            onPress={() => setIntento((numero) => numero + 1)}
          />
        </View>
      ) : eventos.length === 0 ? (
        <View style={[styles.estado, styles.vacio]}>
          <Ionicons name="search-outline" size={40} color={colors.primario} />
          <Text style={text.subtitulo}>No encontramos eventos</Text>
          <Text style={[text.cuerpo, styles.centro]}>
            {hayFiltros
              ? 'Prueba quitando algún filtro o buscando otra palabra.'
              : 'No hay eventos próximos por ahora.'}
          </Text>
          {hayFiltros ? (
            <Button titulo="Limpiar filtros" variante="contorno" onPress={limpiarFiltros} />
          ) : null}
        </View>
      ) : mostrarLista ? (
        <View style={[styles.grilla, cargando && styles.actualizando]}>
          {eventos.map((evento) => (
            <TarjetaEvento
              key={evento.id}
              evento={evento}
              compacta={esMovil}
              style={{ width: esMovil ? '100%' : anchoTarjeta }}
              onPress={() => verDetalle(evento.id)}
              onErrorFavorito={setErrorFavorito}
            />
          ))}
        </View>
      ) : null}
    </>
  );

  return (
    <Screen anchoMaximo={esMovil ? undefined : ANCHO_WEB}>
      {esMovil ? (
        <>
          <View style={styles.cabecera}>
            <Titulo texto="Encuentra tu" acento="plan" />
            <Avatar onPress={() => router.push('/perfil')} />
          </View>
          {buscador}
          {segmentado}
          {filtros}
          {resumen}
          {resultados}
        </>
      ) : (
        <View style={styles.dosColumnas}>
          <Card style={styles.lateral}>
            <View style={styles.cabeceraFiltros}>
              <Text style={text.tituloMd}>Filtros</Text>
            </View>
            {filtros}
          </Card>
          <View style={styles.principal}>
            <View style={styles.cabecera}>
              <Titulo texto="Encuentra tu" acento="plan" tamano="xl" />
              <View style={styles.segmentadoWeb}>{segmentado}</View>
            </View>
            {buscador}
            {resumen}
            {resultados}
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  dosColumnas: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.lg,
  },
  lateral: {
    width: ANCHO_FILTROS,
    padding: spacing.lg - 4,
    gap: spacing.md,
  },
  cabeceraFiltros: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  principal: {
    flex: 1,
    gap: spacing.md,
  },
  segmentadoWeb: {
    width: 230,
  },
  grupo: {
    gap: spacing.sm,
  },
  filaChips: {
    marginHorizontal: -spacing.md,
    flexGrow: 0,
  },
  chips: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  chipsWeb: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 0,
  },
  resumen: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 40,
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
  actualizando: {
    opacity: 0.6,
  },
});
