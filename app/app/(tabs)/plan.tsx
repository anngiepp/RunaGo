import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { Alerta, Button, Cargando, PideSesion, Screen } from '@/components';
import { useFavoritos } from '@/context/FavoritosContext';
import { ApiError } from '@/lib/api';
import { abrirComoLlegar, abrirRutaPlan } from '@/lib/comoLlegar';
import { fechaCorta, horaCorta } from '@/lib/formato';
import { obtenerPlan } from '@/services/favoritos';
import { colors, fonts, radius, shadows, spacing, text } from '@/theme';
import type { Plan, Tramo } from '@/types';

type Parada = Plan['paradas'][number];

function textoTramo(tramo: Tramo) {
  return tramo.modo === 'A_PIE'
    ? `${tramo.minutos} min a pie`
    : `${tramo.minutos} min en transporte`;
}

function Resumen({ paradas, minutos }: { paradas: Parada[]; minutos: number }) {
  const distritos = new Set(paradas.map((parada) => parada.lugar.distrito));
  const primera = fechaCorta(paradas[0].fechaInicio);
  const ultima = fechaCorta(paradas[paradas.length - 1].fechaInicio);
  const partes = [
    `${paradas.length} ${paradas.length === 1 ? 'parada' : 'paradas'}`,
    primera === ultima ? primera : `${primera} – ${ultima}`,
    distritos.size === 1 ? paradas[0].lugar.distrito : null,
  ].filter(Boolean);

  return (
    <View style={styles.resumen}>
      <Ionicons name="calendar-outline" size={16} color={colors.textoSuave} />
      <Text style={text.cuerpoSm}>{partes.join(' · ')}</Text>
      {minutos > 0 ? <Text style={text.cuerpoSm}>· {minutos} min de traslados</Text> : null}
    </View>
  );
}

function PlanVacio() {
  return (
    <View style={styles.vacio}>
      <View style={styles.circuloVacio}>
        <Ionicons name="map-outline" size={40} color={colors.primario} />
      </View>
      <Text style={[text.cuerpoLg, styles.centro]}>
        Guarda eventos con el botón <Text style={styles.negrita}>Al plan</Text> y aquí armamos tu
        ruta con los tiempos entre cada parada.
      </Text>
      <Button
        titulo="Explorar eventos"
        iconoDerecha="arrow-forward"
        onPress={() => router.navigate('/')}
      />
    </View>
  );
}

export default function PlanScreen() {
  const { alternarPlan } = useFavoritos();
  const [plan, setPlan] = useState<Plan>();
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [sinSesion, setSinSesion] = useState(false);
  const [errorAccion, setErrorAccion] = useState('');
  const [quitando, setQuitando] = useState<number>();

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

  async function abrir(accion: () => Promise<void>) {
    setErrorAccion('');
    try {
      await accion();
    } catch (e) {
      setErrorAccion(e instanceof Error ? e.message : 'No pudimos abrir Google Maps.');
    }
  }

  const paradas = plan?.paradas ?? [];
  const vacio = paradas.length === 0;
  // Si el plan ocupa varios días, cada parada muestra también su fecha
  const variosDias = new Set(paradas.map((parada) => fechaCorta(parada.fechaInicio))).size > 1;

  return (
    <Screen>
      <Text style={text.tituloXl}>
        {!cargando && !error && vacio ? 'Tu plan está ' : 'Tu plan de '}
        <Text style={text.acento}>{!cargando && !error && vacio ? 'vacío' : 'salida'}</Text>
      </Text>

      {cargando ? (
        <View style={styles.estado}>
          <Cargando mensaje="Armando tu plan..." />
        </View>
      ) : sinSesion ? (
        <PideSesion />
      ) : error ? (
        <View style={styles.estado}>
          <Alerta mensaje={error} />
          <Button titulo="Reintentar" variante="contorno" onPress={reintentar} />
        </View>
      ) : vacio ? (
        <PlanVacio />
      ) : (
        <>
          <Resumen paradas={paradas} minutos={plan?.minutosTotales ?? 0} />
          {errorAccion ? <Alerta mensaje={errorAccion} /> : null}

          <View>
            {paradas.map((parada, i) => {
              const tramo = plan?.tramos[i];
              const siguiente = paradas[i + 1];
              return (
                <View key={parada.id}>
                  <View style={styles.fila}>
                    <View style={styles.columnaLinea}>
                      {i > 0 ? <View style={[styles.linea, styles.lineaArriba]} /> : null}
                      {siguiente ? <View style={[styles.linea, styles.lineaAbajo]} /> : null}
                      <View style={styles.numero}>
                        <Text style={styles.textoNumero}>{i + 1}</Text>
                      </View>
                    </View>
                    <Pressable
                      onPress={() => router.push(`/evento/${parada.id}`)}
                      accessibilityRole="button"
                      accessibilityLabel={`Ver ${parada.titulo}`}
                      style={({ pressed }) => [styles.tarjeta, pressed && styles.presionada]}
                    >
                      <View style={styles.textoTarjeta}>
                        <Text style={styles.hora}>
                          {variosDias ? `${fechaCorta(parada.fechaInicio)} · ` : ''}
                          {horaCorta(parada.fechaInicio)}
                        </Text>
                        <Text style={styles.titulo} numberOfLines={2}>
                          {parada.titulo}
                        </Text>
                        <Text style={text.cuerpoSm} numberOfLines={1}>
                          {parada.lugar.nombre} · {parada.lugar.distrito}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => quitar(parada.id)}
                        disabled={quitando === parada.id}
                        accessibilityRole="button"
                        accessibilityLabel={`Quitar ${parada.titulo} del plan`}
                        hitSlop={8}
                        style={styles.quitar}
                      >
                        <Ionicons name="close" size={20} color={colors.textoSuave} />
                      </Pressable>
                    </Pressable>
                  </View>

                  {tramo && siguiente ? (
                    <View style={styles.fila}>
                      <View style={styles.columnaLinea}>
                        <View style={[styles.linea, styles.lineaCompleta]} />
                      </View>
                      <Pressable
                        onPress={() => abrir(() => abrirComoLlegar(siguiente.lugar, parada.lugar))}
                        accessibilityRole="button"
                        accessibilityLabel={`${textoTramo(tramo)} hasta ${siguiente.titulo}. Ver en Google Maps`}
                        style={({ pressed }) => [styles.tramo, pressed && styles.presionada]}
                      >
                        <Ionicons
                          name={tramo.modo === 'A_PIE' ? 'walk-outline' : 'bus-outline'}
                          size={16}
                          color={colors.texto}
                        />
                        <Text style={styles.textoTramo}>{textoTramo(tramo)}</Text>
                        {tramo.distanciaKm > 0 ? (
                          <Text style={styles.distancia}>· {tramo.distanciaKm} km</Text>
                        ) : null}
                        <Ionicons name="open-outline" size={14} color={colors.textoSuave} />
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>

          <View style={styles.nota}>
            <Ionicons name="information-circle-outline" size={16} color={colors.textoSuave} />
            <Text style={[text.cuerpoSm, styles.textoNota]}>
              Los tiempos son estimados, en línea recta. Toca un tramo para ver la ruta en
              transporte público.
            </Text>
          </View>

          <View style={styles.pie}>
            <Button
              titulo="Abrir ruta en Google Maps"
              iconoDerecha="navigate-outline"
              onPress={() => abrir(() => abrirRutaPlan(paradas.map((parada) => parada.lugar)))}
            />
            <Text style={[text.cuerpoSm, styles.centro]}>
              {paradas.length === 1
                ? '1 parada · transporte público'
                : `${paradas.length} paradas en orden desde tu ubicación`}
            </Text>
          </View>
        </>
      )}
    </Screen>
  );
}

const ANCHO_LINEA = 40;

const styles = StyleSheet.create({
  estado: {
    minHeight: 260,
    justifyContent: 'center',
    gap: spacing.md,
  },
  resumen: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  fila: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  columnaLinea: {
    width: ANCHO_LINEA,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linea: {
    position: 'absolute',
    left: ANCHO_LINEA / 2 - 1,
    borderLeftWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.primario,
  },
  lineaArriba: {
    top: 0,
    height: '50%',
  },
  lineaAbajo: {
    top: '50%',
    bottom: 0,
  },
  lineaCompleta: {
    top: 0,
    bottom: 0,
  },
  numero: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primario,
  },
  textoNumero: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.sobrePrimario,
  },
  tarjeta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
    ...shadows.suave,
  },
  presionada: {
    opacity: 0.85,
  },
  textoTarjeta: {
    flex: 1,
    gap: 2,
  },
  hora: {
    ...text.etiqueta,
    fontSize: 12,
    color: colors.textoMedio,
  },
  titulo: {
    fontFamily: fonts.bold,
    fontSize: 16,
    lineHeight: 21,
    color: colors.texto,
  },
  quitar: {
    padding: 2,
  },
  tramo: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    marginVertical: spacing.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.bordeSuave,
    backgroundColor: colors.crema,
  },
  textoTramo: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.texto,
  },
  distancia: {
    ...text.cuerpoSm,
    fontSize: 12,
  },
  nota: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  textoNota: {
    flex: 1,
  },
  pie: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  centro: {
    textAlign: 'center',
    color: colors.textoSuave,
  },
  vacio: {
    alignItems: 'center',
    gap: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  circuloVacio: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.crema,
  },
  negrita: {
    fontFamily: fonts.bold,
    color: colors.texto,
  },
});
