import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useFavoritos } from '@/context/FavoritosContext';
import { ApiError } from '@/lib/api';
import { abrirComoLlegar, abrirRutaPlan } from '@/lib/comoLlegar';
import { volver } from '@/lib/navegacion';
import { guardarRuta, quitarRuta } from '@/services/rutas';
import { colors, fonts, radius, spacing, text } from '@/theme';
import type { Evento, Tramo } from '@/types';
import { Alerta } from './Alerta';
import { Button } from './Button';
import { ListaParadas } from './ListaParadas';
import { Screen } from './Screen';

export type ResultadoAgregar = { agregados: number; yaEstaban: number };

type Props = {
  nombre: string;
  descripcion: string;
  motivo?: string;
  eventos: Evento[];
  tramos: Tramo[];
  minutosTotales: number;
  // Solo las rutas populares tienen id y se pueden guardar
  rutaId?: number;
  esGuardada?: boolean;
  guardadas?: number;
  onAgregarPlan: () => Promise<ResultadoAgregar>;
};

function mensajeAgregados({ agregados, yaEstaban }: ResultadoAgregar) {
  const partes = [];
  if (agregados > 0) {
    partes.push(`Agregamos ${agregados} ${agregados === 1 ? 'evento' : 'eventos'} a tu plan`);
  }
  if (yaEstaban > 0) {
    partes.push(
      `${yaEstaban} ${yaEstaban === 1 ? 'ya estaba' : 'ya estaban'}${agregados === 0 ? ' en tu plan' : ''}`,
    );
  }
  return partes.join(' · ');
}

export function DetalleRuta({
  nombre,
  descripcion,
  motivo,
  eventos,
  tramos,
  minutosTotales,
  rutaId,
  esGuardada = false,
  guardadas = 0,
  onAgregarPlan,
}: Props) {
  const { cerrarSesion } = useAuth();
  const { recargar } = useFavoritos();
  const [guardada, setGuardada] = useState(esGuardada);
  const [totalGuardadas, setTotalGuardadas] = useState(guardadas);
  const [guardando, setGuardando] = useState(false);
  const [agregando, setAgregando] = useState(false);
  const [exito, setExito] = useState('');
  const [error, setError] = useState('');
  const [sinSesion, setSinSesion] = useState(false);

  function mostrarError(e: unknown, porDefecto: string) {
    if (e instanceof ApiError && e.status === 401) {
      setSinSesion(true);
      return;
    }
    setError(e instanceof Error ? e.message : porDefecto);
  }

  function limpiar() {
    setExito('');
    setError('');
    setSinSesion(false);
  }

  async function agregar() {
    limpiar();
    setAgregando(true);
    try {
      const resultado = await onAgregarPlan();
      recargar();
      setExito(mensajeAgregados(resultado));
    } catch (e) {
      mostrarError(e, 'No pudimos agregar la ruta a tu plan');
    } finally {
      setAgregando(false);
    }
  }

  async function alternarGuardada() {
    if (!rutaId) return;
    limpiar();
    setGuardando(true);
    try {
      if (guardada) {
        await quitarRuta(rutaId);
        setGuardada(false);
        setTotalGuardadas((total) => Math.max(0, total - 1));
      } else {
        await guardarRuta(rutaId);
        setGuardada(true);
        setTotalGuardadas((total) => total + 1);
      }
    } catch (e) {
      mostrarError(e, 'No pudimos guardar la ruta');
    } finally {
      setGuardando(false);
    }
  }

  async function abrirMapa() {
    limpiar();
    try {
      if (eventos.length === 1) await abrirComoLlegar(eventos[0].lugar);
      else await abrirRutaPlan(eventos.map((evento) => evento.lugar));
    } catch (e) {
      mostrarError(e, 'No pudimos abrir Google Maps.');
    }
  }

  const palabras = nombre.split(' ');
  const ultima = palabras.pop();
  const datos = [
    `${eventos.length} ${eventos.length === 1 ? 'parada' : 'paradas'}`,
    minutosTotales > 0 ? `${minutosTotales} min de traslados` : null,
    rutaId ? `${totalGuardadas} ${totalGuardadas === 1 ? 'la guardó' : 'la guardaron'}` : null,
  ].filter(Boolean);

  return (
    <Screen>
      <Pressable onPress={volver} accessibilityRole="button" style={styles.volver}>
        <Ionicons name="arrow-back" size={18} color={colors.textoSuave} />
        <Text style={text.cuerpoSm}>Rutas</Text>
      </Pressable>

      <Text style={text.tituloXl}>
        {palabras.join(' ')} <Text style={text.acento}>{ultima}</Text>
      </Text>
      {motivo ? (
        <View style={styles.motivo}>
          <Ionicons
            name={motivo.startsWith('Coincide') ? 'sparkles-outline' : 'navigate-outline'}
            size={14}
            color={colors.texto}
          />
          <Text style={styles.textoMotivo}>{motivo}</Text>
        </View>
      ) : null}
      <Text style={text.cuerpoLg}>{descripcion}</Text>
      <Text style={text.cuerpoSm}>{datos.join(' · ')}</Text>

      {eventos.length === 0 ? (
        <Alerta mensaje="Esta ruta ya no tiene eventos próximos." />
      ) : (
        <ListaParadas paradas={eventos} tramos={tramos} onError={setError} />
      )}

      {eventos.length > 1 ? (
        <View style={styles.nota}>
          <Ionicons name="information-circle-outline" size={16} color={colors.textoSuave} />
          <Text style={[text.cuerpoSm, styles.textoNota]}>
            Los tiempos son estimados, en línea recta. Toca un tramo para ver la ruta en transporte
            público.
          </Text>
        </View>
      ) : null}

      {exito ? (
        <View style={styles.aviso}>
          <Alerta mensaje={exito} tipo="exito" />
          <Button
            titulo="Ver mi plan"
            variante="texto"
            iconoDerecha="arrow-forward"
            onPress={() => router.navigate('/plan')}
          />
        </View>
      ) : null}
      {error ? <Alerta mensaje={error} /> : null}
      {sinSesion ? (
        <View style={styles.aviso}>
          <Alerta mensaje="Inicia sesión para guardar rutas o agregarlas a tu plan." />
          <Button titulo="Iniciar sesión" variante="contorno" onPress={cerrarSesion} />
        </View>
      ) : null}

      {eventos.length > 0 ? (
        <View style={styles.acciones}>
          <Button
            titulo="Agregar a mi plan"
            iconoDerecha="add-circle-outline"
            cargando={agregando}
            onPress={agregar}
          />
          <View style={styles.fila}>
            {rutaId ? (
              <Pressable
                onPress={alternarGuardada}
                disabled={guardando}
                accessibilityRole="button"
                accessibilityLabel={guardada ? 'Quitar de guardadas' : 'Guardar ruta'}
                accessibilityState={{ selected: guardada, disabled: guardando }}
                style={({ pressed }) => [
                  styles.botonGuardar,
                  guardada && styles.guardada,
                  pressed && styles.presionado,
                ]}
              >
                <Ionicons
                  name={guardada ? 'bookmark' : 'bookmark-outline'}
                  size={18}
                  color={guardada ? colors.primario : colors.texto}
                />
                <Text style={styles.textoGuardar}>
                  {guardada ? 'Ruta guardada' : 'Guardar ruta'}
                </Text>
              </Pressable>
            ) : null}
            <Button
              titulo={eventos.length === 1 ? 'Cómo llegar' : 'Abrir ruta en Google Maps'}
              variante="contorno"
              iconoDerecha="navigate-outline"
              onPress={abrirMapa}
              style={styles.botonMapa}
            />
          </View>
          <Text style={[text.cuerpoSm, styles.centro]}>
            {eventos.length === 1
              ? 'Ruta en transporte público desde tu ubicación'
              : `${eventos.length} paradas en orden desde tu ubicación`}
          </Text>
        </View>
      ) : null}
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
  motivo: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    paddingVertical: 2,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.mentaSuave,
  },
  textoMotivo: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.texto,
  },
  nota: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  textoNota: {
    flex: 1,
  },
  aviso: {
    gap: spacing.xs,
  },
  acciones: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  fila: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  botonGuardar: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  guardada: {
    backgroundColor: colors.crema,
    borderColor: colors.primario,
  },
  presionado: {
    opacity: 0.7,
  },
  textoGuardar: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.texto,
  },
  botonMapa: {
    flexGrow: 1,
  },
  centro: {
    textAlign: 'center',
    color: colors.textoSuave,
  },
});
