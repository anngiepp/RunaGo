import { Fragment } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { abrirComoLlegar } from '@/lib/comoLlegar';
import { fechaCorta, horaCorta } from '@/lib/formato';
import { fondoCss, fonts } from '@/theme';
import type { Evento, Tramo } from '@/types';
import { Icono } from './Icono';
import { Insignia } from './Insignia';
import { PortadaEvento } from './PortadaEvento';

type Props = {
  paradas: Evento[];
  tramos: Tramo[];
  onQuitar?: (eventoId: number) => void;
  quitando?: number;
  onError?: (mensaje: string) => void;
  estilo?: 'ruta' | 'plan'; // ruta: números lila · plan: horas y puntos coral
  sinDias?: boolean;
  grande?: boolean;
};

export function textoTramo(tramo: Tramo) {
  return tramo.modo === 'A_PIE' ? `A pie · ${tramo.minutos} min` : `Transporte · ${tramo.minutos} min`;
}

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

// "Día 1 · Sáb 24" con líneas a los lados
export function SeparadorDia({ texto, color = '#4B2F86', linea = '#C9ADF5' }: { texto: string; color?: string; linea?: string }) {
  const gradiente = fondoCss(`linear-gradient(90deg, transparent, ${linea}, transparent)`);
  return (
    <View style={styles.separador}>
      <View style={[styles.lineaDia, gradiente]} />
      <Text style={[styles.textoDia, { color }]}>{texto}</Text>
      <View style={[styles.lineaDia, gradiente]} />
    </View>
  );
}

// Número brillante de la parada (lila en rutas)
export function NumeroParada({ numero, tamano = 30, coral = false }: { numero: number; tamano?: number; coral?: boolean }) {
  return (
    <View style={[styles.numero, { width: tamano, height: tamano, borderRadius: tamano / 2 }, fondoCss(coral ? 'radial-gradient(circle at 40% 30%, #F8A98E, #D9604E)' : 'radial-gradient(circle at 40% 30%, #C9ADF5, #7350B8)'), coral && styles.numeroCoral]}>
      <View style={styles.reflejoNumero} />
      <Text style={[styles.textoNumero, { fontSize: tamano * 0.43 }]}>{numero}</Text>
    </View>
  );
}

// Paradas en línea de tiempo con el tramo entre cada una (lo usan el Plan y las Rutas).
// Si hay varios días, se separan por día y entre días distintos no hay tramo
export function ListaParadas({ paradas, tramos, onQuitar, quitando, onError, estilo = 'ruta', sinDias = false, grande = false }: Props) {
  const dias = Array.from(new Set(paradas.map((p) => fechaCorta(p.fechaInicio))));
  const variosDias = dias.length > 1 && !sinDias;
  const esPlan = estilo === 'plan';

  async function abrirTramo(hasta: Evento, desde: Evento) {
    try {
      await abrirComoLlegar(hasta.lugar, desde.lugar);
    } catch (e) {
      onError?.(e instanceof Error ? e.message : 'No pudimos abrir Google Maps.');
    }
  }

  function textoDia(fecha: string, numero: number) {
    const d = new Date(new Date(fecha).getTime() - 5 * 60 * 60 * 1000);
    const corto = fechaCorta(fecha).replace(/ \w+$/, '');
    return esPlan ? `${DIAS[d.getUTCDay()]} ${d.getUTCDate()}` : `Día ${numero} · ${corto}`;
  }

  return (
    <View>
      {paradas.map((parada, i) => {
        const siguiente = paradas[i + 1];
        const tramo = siguiente ? tramos.find((t) => t.desdeEventoId === parada.id && t.hastaEventoId === siguiente.id) : undefined;
        const nuevoDia = i === 0 || fechaCorta(paradas[i - 1].fechaInicio) !== fechaCorta(parada.fechaInicio);
        const ultimoDelDia = !siguiente || fechaCorta(siguiente.fechaInicio) !== fechaCorta(parada.fechaInicio);
        return (
          <Fragment key={parada.id}>
            {variosDias && nuevoDia ? (
              <SeparadorDia
                texto={textoDia(parada.fechaInicio, dias.indexOf(fechaCorta(parada.fechaInicio)) + 1)}
                color={esPlan ? '#B4472F' : '#4B2F86'}
                linea={esPlan ? '#F3B9A6' : '#C9ADF5'}
              />
            ) : null}
            <View style={styles.fila}>
              {esPlan ? <Text style={styles.hora}>{horaCorta(parada.fechaInicio)}</Text> : null}
              <View style={[styles.riel, esPlan && styles.rielPlan]}>
                {esPlan ? (
                  <View style={[styles.punto, fondoCss('radial-gradient(circle at 35% 30%, #FFFFFF, #F8A98E 45%, #D9604E)')]} />
                ) : (
                  <NumeroParada numero={i + 1} />
                )}
                {!ultimoDelDia || (tramo && !esPlan) ? <View style={[styles.lineaRiel, esPlan && styles.lineaPlan]} /> : null}
              </View>
              <View style={styles.flex}>
                <View style={styles.tarjeta}>
                  <Pressable
                    onPress={() => router.push(`/evento/${parada.id}`)}
                    accessibilityRole="button"
                    accessibilityLabel={`Ver ${parada.titulo}`}
                    style={({ pressed }) => [styles.toque, pressed && styles.presionada]}
                  >
                    <PortadaEvento imagenUrl={parada.imagenUrl} categoria={parada.categoria.nombre} style={[styles.foto, grande && styles.fotoGrande]} tamanoIcono={20} />
                    <View style={styles.flex}>
                      <Insignia texto={parada.categoria.nombre} chica />
                      <Text style={[styles.titulo, grande && styles.tituloGrande]} numberOfLines={2}>{parada.titulo}</Text>
                      <Text style={[styles.meta, grande && styles.metaGrande]} numberOfLines={1}>
                        {esPlan ? parada.lugar.distrito : horaCorta(parada.fechaInicio)}
                      </Text>
                    </View>
                  </Pressable>
                  {/* La X va al lado del Pressable: en web no puede haber un botón dentro de otro */}
                  {onQuitar ? (
                    <Pressable
                      onPress={() => onQuitar(parada.id)}
                      disabled={quitando === parada.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Quitar ${parada.titulo} del plan`}
                      hitSlop={8}
                      style={styles.quitar}
                    >
                      <Icono nombre="x" tamano={12} color="#A495A0" grosor={2.6} />
                    </Pressable>
                  ) : null}
                </View>
                {tramo && siguiente && !ultimoDelDia ? (
                  <Pressable
                    onPress={() => abrirTramo(siguiente, parada)}
                    accessibilityRole="button"
                    accessibilityLabel={`${textoTramo(tramo)} hasta ${siguiente.titulo}. Ver en Google Maps`}
                    style={[styles.tramo, tramo.modo !== 'A_PIE' && styles.tramoBus]}
                  >
                    <Icono nombre={tramo.modo === 'A_PIE' ? 'walk' : 'bus'} tamano={13} color={tramo.modo === 'A_PIE' ? '#7A6874' : '#1F4F73'} grosor={2.3} />
                    <Text style={[styles.textoTramo, tramo.modo !== 'A_PIE' && styles.textoBus]}>
                      {textoTramo(tramo)}
                      {tramo.distanciaKm > 0 ? ` · ${String(tramo.distanciaKm).replace('.', ',')} km` : ''}
                    </Text>
                  </Pressable>
                ) : (
                  <View style={styles.espacio} />
                )}
              </View>
            </View>
          </Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  separador: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 10 },
  lineaDia: { flex: 1, height: 1.5 },
  textoDia: { fontFamily: fonts.extrabold, fontSize: 12.5 },
  fila: { flexDirection: 'row', gap: 10 },
  hora: { width: 44, textAlign: 'right', fontFamily: fonts.extrabold, fontSize: 11.5, color: '#D9604E', paddingTop: 14 },
  riel: { width: 30, alignItems: 'center' },
  rielPlan: { width: 14, paddingTop: 16 },
  punto: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: '#FFFFFF', boxShadow: '0px 2px 6px rgba(217,96,78,0.4)' },
  lineaRiel: { flex: 1, width: 0, borderLeftWidth: 3, borderStyle: 'dashed', borderColor: '#C9ADF5', marginVertical: 3 },
  lineaPlan: { borderLeftWidth: 2.5, borderColor: '#F3B9A6' },
  numero: { alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: '#FFFFFF', boxShadow: '0px 4px 10px rgba(115,80,184,0.35)', overflow: 'hidden', backgroundColor: '#8463CF' },
  numeroCoral: { backgroundColor: '#E2704F', boxShadow: '0px 4px 10px rgba(217,96,78,0.35)' },
  reflejoNumero: { position: 'absolute', left: '18%', top: '8%', width: '55%', height: '38%', borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.5)' },
  textoNumero: { fontFamily: fonts.extrabold, color: '#FFFFFF' },
  tarjeta: { flexDirection: 'row', alignItems: 'center', borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.82)', borderWidth: 1.5, borderColor: '#FFFFFF', boxShadow: '0px 4px 10px rgba(150,120,160,0.08)' },
  toque: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8 },
  presionada: { opacity: 0.85 },
  foto: { width: 50, height: 50, borderRadius: 13, borderWidth: 2, borderColor: '#FFFFFF' },
  fotoGrande: { width: 58, height: 58 },
  titulo: { fontFamily: fonts.extrabold, fontSize: 13, lineHeight: 16, color: '#3A2E39', marginTop: 3, marginBottom: 1 },
  tituloGrande: { fontSize: 14 },
  meta: { fontFamily: fonts.semibold, fontSize: 10.5, color: '#7A6874' },
  metaGrande: { fontSize: 12 },
  quitar: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 8, backgroundColor: 'rgba(255,255,255,0.9)', borderWidth: 1.5, borderColor: '#FFFFFF' },
  tramo: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6, marginTop: 7, marginBottom: 10, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.85)', borderWidth: 1.5, borderColor: '#FFFFFF' },
  tramoBus: { backgroundColor: '#E3F1FB' },
  textoTramo: { fontFamily: fonts.extrabold, fontSize: 10.5, color: '#7A6874' },
  textoBus: { color: '#1F4F73' },
  espacio: { height: 10 },
});
