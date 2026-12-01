import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import type { Evento, Tramo } from '@/types';
import { NumeroParada } from './ListaParadas';
import { MapaDecorativo } from './MapaDecorativo';

type Props = {
  paradas: Evento[];
  tramos: Tramo[];
  style?: StyleProp<ViewStyle>;
  ancho?: number;
  alto?: number;
  color?: 'lila' | 'coral';
};

// Mapa ilustrado con las paradas numeradas: tramos a pie punteados y en transporte con línea sólida
export function MapaRuta({ paradas, tramos, style, ancho = 400, alto = 260, color = 'lila' }: Props) {
  const n = paradas.length;
  const puntos = paradas.map((_, i) => {
    const x = n === 1 ? 0.5 : 0.2 + (0.65 * i) / (n - 1);
    const y = 0.65 - (i % 2 === 0 ? 0 : 0.22) - (0.25 * i) / Math.max(1, n - 1);
    return { x, y };
  });
  const lineas = puntos.slice(1).map((p, i) => {
    const a = puntos[i];
    const t = tramos.find((x) => x.desdeEventoId === paradas[i].id && x.hastaEventoId === paradas[i + 1].id);
    const x1 = a.x * ancho;
    const y1 = a.y * alto;
    const x2 = p.x * ancho;
    const y2 = p.y * alto;
    const d = `M${x1} ${y1} Q ${(x1 + x2) / 2 + 18} ${(y1 + y2) / 2 - 10} ${x2} ${y2}`;
    return { d, aPie: !t || t.modo === 'A_PIE' };
  });
  const principal = color === 'lila' ? '#7350B8' : '#D9604E';

  return (
    <MapaDecorativo style={style} ancho={ancho} alto={alto} costa={0.06}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${ancho} ${alto}`} preserveAspectRatio="none" style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <LinearGradient id="rg" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={color === 'lila' ? '#9A7AE0' : '#F2A07F'} />
            <Stop offset="1" stopColor={color === 'lila' ? '#5AA6D8' : '#E2704F'} />
          </LinearGradient>
        </Defs>
        {lineas.map((l, i) =>
          l.aPie ? (
            <Path key={i} d={l.d} stroke={principal} strokeWidth={4} strokeDasharray="2 8" strokeLinecap="round" fill="none" />
          ) : (
            <G key={i}>
              <Path d={l.d} stroke="#FFFFFF" strokeWidth={9} fill="none" strokeLinecap="round" />
              <Path d={l.d} stroke="url(#rg)" strokeWidth={5} fill="none" strokeLinecap="round" />
            </G>
          ),
        )}
      </Svg>
      {puntos.map((p, i) => (
        <View key={paradas[i].id} style={[styles.ancla, { left: `${p.x * 100}%`, top: `${p.y * 100}%` }]}>
          <NumeroParada numero={i + 1} coral={color === 'coral'} tamano={color === 'coral' ? 26 : 30} />
        </View>
      ))}
    </MapaDecorativo>
  );
}

const styles = StyleSheet.create({
  ancla: { position: 'absolute', marginLeft: -15, marginTop: -15 },
});
