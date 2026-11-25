import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { Alerta, Button, Cargando, ListaParadas, PideSesion, Screen } from '@/components';
import { useFavoritos } from '@/context/FavoritosContext';
import { ApiError } from '@/lib/api';
import { abrirRutaPlan } from '@/lib/comoLlegar';
import { fechaCorta } from '@/lib/formato';
import { obtenerPlan } from '@/services/favoritos';
import { colors, fonts, radius, spacing, text } from '@/theme';
import type { Plan } from '@/types';

type Parada = Plan['paradas'][number];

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

          <ListaParadas
            paradas={paradas}
            tramos={plan?.tramos ?? []}
            onQuitar={quitar}
            quitando={quitando}
            onError={setErrorAccion}
          />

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
