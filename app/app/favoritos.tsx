import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import {
  Alerta,
  Brillo,
  Button,
  CabeceraExplorador,
  Cargando,
  Chip,
  Icono,
  PideSesion,
  Screen,
  TarjetaEvento,
  Titulo,
} from '@/components';
import { hoyEnLima, rangoFinDeSemana } from '@/lib/fechasBusqueda';
import { useFavoritos } from '@/context/FavoritosContext';
import { useEsMovil } from '@/hooks/useEsMovil';
import { ApiError } from '@/lib/api';
import { volver } from '@/lib/navegacion';
import { listarFavoritos } from '@/services/favoritos';
import { fonts, layout, vertical, vidrio } from '@/theme';
import type { EventoFavorito } from '@/types';
import { useVentana } from '@/hooks/useVentana';

const ANCHO_WEB = layout.anchoWeb;

export default function FavoritosScreen() {
  const esMovil = useEsMovil();
  const { width } = useVentana();
  const { esFavorito, estaEnPlan, alternarPlan } = useFavoritos();
  const [filtro, setFiltro] = useState<'todos' | 'proximos' | 'finde' | 'pasados'>('todos');
  const [agregando, setAgregando] = useState(false);
  const [favoritos, setFavoritos] = useState<EventoFavorito[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [sinSesion, setSinSesion] = useState(false);
  const [errorFavorito, setErrorFavorito] = useState('');

  const cargar = useCallback(() => {
    return listarFavoritos()
      .then((lista) => {
        setFavoritos(lista);
        setError('');
      })
      .catch((e: Error) => {
        setSinSesion(e instanceof ApiError && e.status === 401);
        setError(e.message);
      })
      .finally(() => setCargando(false));
  }, []);

  // Se recarga cada vez que se entra, por si se guardó algo en otra pantalla
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  function reintentar() {
    setCargando(true);
    cargar();
  }

  // Si se quita el corazón aquí mismo, la tarjeta desaparece de la lista
  const visibles = favoritos.filter((evento) => esFavorito(evento.id));
  const hoy = hoyEnLima();
  const dia = (e: EventoFavorito) => hoyEnLima(new Date(e.fechaInicio));
  const finde = rangoFinDeSemana();
  const yaPaso = (e: EventoFavorito) => dia(e) < hoy;
  const proximos = visibles.filter((e) => !yaPaso(e));
  const filtrados = visibles
    .filter((e) =>
      filtro === 'proximos'
        ? !yaPaso(e)
        : filtro === 'finde'
          ? dia(e) >= finde.desde && dia(e) <= finde.hasta
          : filtro === 'pasados'
            ? yaPaso(e)
            : true,
    )
    .sort((a, b) => Number(yaPaso(a)) - Number(yaPaso(b)));
  const columnas = esMovil ? 2 : 4;
  const anchoContenido = Math.min(width, ANCHO_WEB) - (esMovil ? 36 : 112);
  const separacion = esMovil ? 10 : 18;
  const anchoTarjeta = (anchoContenido - separacion * (columnas - 1)) / columnas;

  async function agregarProximos() {
    setAgregando(true);
    setErrorFavorito('');
    try {
      for (const evento of proximos) {
        if (!estaEnPlan(evento.id)) await alternarPlan(evento.id);
      }
      router.navigate('/plan');
    } catch (e) {
      setErrorFavorito(e instanceof Error ? e.message : 'No pudimos agregarlos a tu plan');
    } finally {
      setAgregando(false);
    }
  }

  const filtros: { clave: typeof filtro; texto: string }[] = [
    { clave: 'todos', texto: `Todos · ${visibles.length}` },
    { clave: 'proximos', texto: `Próximos · ${proximos.length}` },
    { clave: 'finde', texto: 'Este finde' },
    { clave: 'pasados', texto: `Ya pasaron · ${visibles.length - proximos.length}` },
  ];

  const contenido = cargando ? (
    <View style={styles.estado}>
      <Cargando mensaje="Cargando tus favoritos..." />
    </View>
  ) : sinSesion ? (
    <PideSesion />
  ) : error ? (
    <View style={styles.estado}>
      <Alerta mensaje={error} />
      <Button titulo="Reintentar" variante="contorno" iconoIzquierda="retry" onPress={reintentar} />
    </View>
  ) : visibles.length === 0 ? (
    <View style={[styles.estado, styles.vacio]}>
      <View style={[styles.ilustracion, vertical('#FDE3EC', '#E8869F')]}>
        <Brillo />
        <Icono nombre="heart" tamano={54} color="#3A2E39" grosor={1.8} />
      </View>
      <Titulo
        texto="Aún no tienes"
        acento="favoritos"
        color="rojo"
        tamano={24}
        style={styles.centrado}
      />
      <Text style={styles.textoVacio}>
        Toca el corazón en cualquier evento para guardarlo aquí.
      </Text>
      <Button
        titulo="Explorar eventos"
        iconoIzquierda="home"
        onPress={() => router.navigate('/')}
      />
    </View>
  ) : (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtros}
        style={esMovil && styles.sangria}
      >
        {filtros.map((f) => (
          <Chip
            key={f.clave}
            etiqueta={f.texto}
            quitar={false}
            seleccionado={filtro === f.clave}
            onPress={() => setFiltro(f.clave)}
          />
        ))}
      </ScrollView>
      {errorFavorito ? <Alerta mensaje={errorFavorito} /> : null}
      <View style={[styles.grilla, { gap: separacion }]}>
        {filtrados.map((evento, i) => (
          <TarjetaEvento
            key={evento.id}
            indice={i}
            evento={evento}
            chica={esMovil}
            altoFoto={esMovil ? 118 : 160}
            pasado={yaPaso(evento)}
            style={{ width: anchoTarjeta }}
            onPress={() => router.push(`/evento/${evento.id}`)}
            onErrorFavorito={setErrorFavorito}
          />
        ))}
      </View>
    </>
  );

  if (esMovil) {
    return (
      <Screen tono="rosa" estiloContenido={styles.contenidoMovil}>
        <Pressable
          onPress={volver}
          accessibilityRole="button"
          accessibilityLabel="Volver"
          style={styles.volver}
        >
          <View style={[styles.redondo, vidrio]}>
            <Brillo redondo />
            <Icono nombre="back" tamano={19} color="#3A2E39" />
          </View>
          <Text style={styles.textoVolver}>Perfil</Text>
        </Pressable>
        <View>
          <Titulo texto="Tus" acento="favoritos" color="rojo" tamano={27} />
          {visibles.length > 0 ? (
            <Text style={styles.subtitulo}>
              {visibles.length} {visibles.length === 1 ? 'evento guardado' : 'eventos guardados'}{' '}
              con corazón
            </Text>
          ) : null}
        </View>
        {contenido}
      </Screen>
    );
  }

  return (
    <View style={styles.flex}>
      <Screen tono="rosa" anchoMaximo={ANCHO_WEB} estiloContenido={styles.contenidoWeb}>
        <View style={styles.cabeceraWeb}>
          <View style={styles.flex}>
            <Titulo texto="Tus" acento="favoritos" color="rojo" tamano={44} />
            {visibles.length > 0 ? (
              <Text style={styles.subtituloWeb}>
                {visibles.length} {visibles.length === 1 ? 'evento guardado' : 'eventos guardados'}{' '}
                con corazón · {proximos.length} próximos
              </Text>
            ) : null}
          </View>
          {proximos.length > 0 ? (
            <Button
              titulo="Agregar próximos a mi plan"
              iconoIzquierda="plus"
              cargando={agregando}
              onPress={agregarProximos}
            />
          ) : null}
        </View>
        {contenido}
      </Screen>
      <CabeceraExplorador activa="favoritos" />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  centrado: { textAlign: 'center' },
  contenidoMovil: { paddingHorizontal: 18, paddingTop: 18, gap: 12 },
  contenidoWeb: { paddingHorizontal: 56, paddingTop: 116, paddingBottom: 40, gap: 18 },
  volver: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'flex-start' },
  redondo: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  textoVolver: { fontFamily: fonts.bold, fontSize: 13, color: '#7A6874' },
  subtitulo: { fontFamily: fonts.semibold, fontSize: 12.5, color: '#7A6874', marginTop: 3 },
  cabeceraWeb: { flexDirection: 'row', alignItems: 'flex-end', gap: 20 },
  subtituloWeb: { fontFamily: fonts.semibold, fontSize: 15, color: '#7A6874', marginTop: 6 },
  sangria: { marginRight: -18, flexGrow: 0 },
  filtros: { gap: 7, paddingRight: 18 },
  grilla: { flexDirection: 'row', flexWrap: 'wrap' },
  estado: { minHeight: 300, justifyContent: 'center', gap: 14 },
  vacio: { alignItems: 'center', paddingHorizontal: 18 },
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
  },
});
