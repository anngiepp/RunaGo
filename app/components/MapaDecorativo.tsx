import { ReactNode } from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { estiloDeCategoria } from '@/lib/categorias';
import { fonts, vertical } from '@/theme';
import { Brillo } from './Brillo';
import { Icono } from './Icono';

type Pin = { x: number; y: number; categoria: string; grande?: boolean };

type Props = {
  style?: StyleProp<ViewStyle>;
  ancho?: number;
  alto?: number;
  costa?: number;
  etiquetas?: boolean;
  pines?: Pin[]; // x e y de 0 a 1
  yo?: { x: number; y: number };
  atribucion?: boolean;
  children?: ReactNode;
};

// Ilustración del mapa de las vistas (mar, playa, calles y parques). Es decoración, no un mapa real
export function MapaDecorativo({
  style,
  ancho = 400,
  alto = 300,
  costa = 0.12,
  etiquetas = false,
  pines = [],
  yo,
  atribucion = true,
  children,
}: Props) {
  const cx = ancho * costa;
  const calles: ReactNode[] = [];
  for (let i = -6; i < ancho / 70 + 8; i++) {
    const x = cx + 40 + i * 72;
    calles.push(<Path key={`v${i}`} d={`M${x} -40 L${x + alto * 0.25} ${alto + 40}`} stroke="#FFFFFF" strokeWidth={i % 3 === 0 ? 9 : 5} strokeLinecap="round" />);
  }
  for (let j = -2; j < alto / 64 + 3; j++) {
    const y = j * 66;
    calles.push(<Path key={`h${j}`} d={`M${cx} ${y} L${ancho + 40} ${y - ancho * 0.12}`} stroke="#FFFFFF" strokeWidth={j % 4 === 1 ? 10 : 5} strokeLinecap="round" />);
  }
  const parques = [
    [ancho * 0.55, alto * 0.18, 90, 60],
    [ancho * 0.3, alto * 0.62, 70, 90],
    [ancho * 0.78, alto * 0.7, 110, 70],
    [ancho * 0.42, alto * 0.05, 60, 40],
  ];
  const mar = `M0 0 H${cx + 30} C ${cx - 10} ${alto * 0.2}, ${cx + 40} ${alto * 0.38}, ${cx + 5} ${alto * 0.55} S ${cx + 50} ${alto * 0.85}, ${cx + 15} ${alto} H0Z`;
  const orilla = `M${cx + 30} 0 C ${cx - 10} ${alto * 0.2}, ${cx + 40} ${alto * 0.38}, ${cx + 5} ${alto * 0.55} S ${cx + 50} ${alto * 0.85}, ${cx + 15} ${alto}`;
  const avenida = `M${cx + 70} -20 C ${cx + 120} ${alto * 0.3}, ${cx + 60} ${alto * 0.6}, ${cx + 110} ${alto + 20}`;

  return (
    <View style={[styles.mapa, style]}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${ancho} ${alto}`} preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="mar" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor="#9FD3EF" />
            <Stop offset="1" stopColor="#CDEAF8" />
          </LinearGradient>
        </Defs>
        <Rect width={ancho} height={alto} fill="#FBF6EC" />
        {parques.map(([x, y, a, b], i) => (
          <Rect key={i} x={x} y={y} width={a} height={b} rx={16} fill="#D4EFBF" transform={`rotate(-7 ${x} ${y})`} />
        ))}
        {calles}
        <Path d={avenida} stroke="#FFE7B0" strokeWidth={13} fill="none" strokeLinecap="round" />
        <Path d={avenida} stroke="#FFF6DC" strokeWidth={7} fill="none" strokeLinecap="round" />
        <Path d={mar} fill="url(#mar)" />
        <Path d={orilla} stroke="#F6E7C4" strokeWidth={16} fill="none" />
        {etiquetas ? (
          <>
            <SvgText x={ancho * 0.5} y={alto * 0.33} fontFamily="Nunito" fontWeight="800" fontSize={12} fill="#A08A6A" letterSpacing={1.5} transform={`rotate(-7 ${ancho * 0.5} ${alto * 0.33})`}>BARRANCO</SvgText>
            <SvgText x={ancho * 0.62} y={alto * 0.08} fontFamily="Nunito" fontWeight="800" fontSize={11} fill="#A08A6A" letterSpacing={1.5} transform={`rotate(-7 ${ancho * 0.62} ${alto * 0.08})`}>MIRAFLORES</SvgText>
            <SvgText x={ancho * 0.55} y={alto * 0.93} fontFamily="Nunito" fontWeight="800" fontSize={11} fill="#A08A6A" letterSpacing={1.5} transform={`rotate(-7 ${ancho * 0.55} ${alto * 0.93})`}>CHORRILLOS</SvgText>
          </>
        ) : null}
      </Svg>
      {pines.map((p, i) => (
        <View key={i} style={[styles.ancla, { left: `${p.x * 100}%`, top: `${p.y * 100}%` }]}>
          <PinMapa categoria={p.categoria} grande={p.grande} />
        </View>
      ))}
      {yo ? <View style={[styles.yo, { left: `${yo.x * 100}%`, top: `${yo.y * 100}%` }]} /> : null}
      {children}
      {atribucion ? <Atribucion style={styles.atribucion} /> : null}
    </View>
  );
}

// Gota del mapa con el degradado e ícono de su categoría
export function PinMapa({ categoria, grande = false }: { categoria: string; grande?: boolean }) {
  const cat = estiloDeCategoria(categoria);
  const t = grande ? 52 : 38;
  return (
    <View
      style={[
        styles.gota,
        { width: t, height: t, borderRadius: t / 2, borderBottomLeftRadius: 4, marginLeft: -t / 2 - (grande ? 0 : 0), marginTop: -t * 1.2 },
        vertical(cat.mosaico[0], cat.mosaico[1]),
        grande && styles.gotaGrande,
      ]}
    >
      <Brillo redondo />
      <View style={styles.derecho}>
        <Icono nombre={cat.icono} tamano={grande ? 22 : 17} color="#3A2E39" grosor={2.3} />
      </View>
    </View>
  );
}

export function Atribucion({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.osm, style]}>
      <Text style={styles.textoOsm}>© OpenStreetMap contributors</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  mapa: { overflow: 'hidden', backgroundColor: '#FBF6EC' },
  ancla: { position: 'absolute', width: 0, height: 0 },
  gota: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    transform: [{ rotate: '-45deg' }],
    boxShadow: '0px 6px 12px rgba(60, 40, 40, 0.25)',
  },
  gotaGrande: { boxShadow: '0px 0px 0px 7px rgba(255,255,255,0.6), 0px 10px 18px rgba(60, 40, 40, 0.3)' },
  derecho: { transform: [{ rotate: '45deg' }] },
  yo: {
    position: 'absolute',
    width: 20,
    height: 20,
    marginLeft: -10,
    marginTop: -10,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    ...vertical('#FF9A92', '#D9483F'),
    backgroundColor: '#D9483F',
    boxShadow: '0px 0px 0px 12px rgba(217, 72, 63, 0.16), 0px 3px 6px rgba(0,0,0,0.2)',
  },
  atribucion: { position: 'absolute', right: 8, bottom: 8 },
  osm: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  textoOsm: { fontFamily: fonts.bold, fontSize: 9.5, color: '#7A6874' },
});
