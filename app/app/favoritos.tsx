import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { Alerta, Button, Cargando, PideSesion, Screen, TarjetaEvento } from '@/components';
import { useFavoritos } from '@/context/FavoritosContext';
import { useEsMovil } from '@/hooks/useEsMovil';
import { ApiError } from '@/lib/api';
import { volver } from '@/lib/navegacion';
import { listarFavoritos } from '@/services/favoritos';
import { colors, spacing, text } from '@/theme';
import type { EventoFavorito } from '@/types';

const ANCHO_WEB = 1120;

export default function FavoritosScreen() {
  const esMovil = useEsMovil();
  const { width } = useWindowDimensions();
  const { esFavorito } = useFavoritos();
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
  const columnas = esMovil ? 1 : width >= 1080 ? 3 : 2;
  const anchoContenido = Math.min(width, ANCHO_WEB) - spacing.md * 2;
  const anchoTarjeta = (anchoContenido - spacing.md * (columnas - 1)) / columnas;

  return (
    <Screen anchoMaximo={esMovil ? undefined : ANCHO_WEB}>
      <Pressable onPress={volver} accessibilityRole="button" style={styles.volver}>
        <Ionicons name="arrow-back" size={18} color={colors.textoSuave} />
        <Text style={text.cuerpoSm}>Volver</Text>
      </Pressable>
      <Text style={text.tituloXl}>
        Mis <Text style={text.acento}>favoritos</Text>
      </Text>

      {cargando ? (
        <View style={styles.estado}>
          <Cargando mensaje="Cargando tus favoritos..." />
        </View>
      ) : sinSesion ? (
        <PideSesion />
      ) : error ? (
        <View style={styles.estado}>
          <Alerta mensaje={error} />
          <Button titulo="Reintentar" variante="contorno" onPress={reintentar} />
        </View>
      ) : visibles.length === 0 ? (
        <View style={[styles.estado, styles.vacio]}>
          <Ionicons name="heart-outline" size={40} color={colors.primario} />
          <Text style={text.subtitulo}>Todavía no guardas eventos</Text>
          <Text style={[text.cuerpo, styles.centro]}>
            Toca el corazón de un evento y aparecerá aquí.
          </Text>
          <Button titulo="Explorar eventos" onPress={() => router.navigate('/')} />
        </View>
      ) : (
        <>
          <Text style={text.cuerpoSm}>
            {visibles.length} {visibles.length === 1 ? 'evento guardado' : 'eventos guardados'}
          </Text>
          {errorFavorito ? <Alerta mensaje={errorFavorito} /> : null}
          <View style={styles.grilla}>
            {visibles.map((evento) => (
              <TarjetaEvento
                key={evento.id}
                evento={evento}
                style={{ width: esMovil ? '100%' : anchoTarjeta }}
                onPress={() => router.push(`/evento/${evento.id}`)}
                onErrorFavorito={setErrorFavorito}
              />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  volver: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'flex-start',
  },
  estado: {
    minHeight: 260,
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
});
