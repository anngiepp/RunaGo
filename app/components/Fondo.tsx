import { Fragment } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Flotante } from './Animaciones';
import Svg, {
  Circle,
  Defs,
  FeGaussianBlur,
  Filter,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import { useEsMovil } from '@/hooks/useEsMovil';
import { capasPorDefecto, fondoCss, fondos, type NombreFondo } from '@/theme';

export type Burbuja = { tamano: number; x: `${number}%` | number; y: `${number}%` | number };

type Props = {
  tono: NombreFondo;
  burbujas?: Burbuja[];
};

const burbujasWeb: Burbuja[] = [
  { tamano: 80, x: '94%', y: '58%' },
  { tamano: 40, x: '1%', y: '72%' },
];

// Fondo de las vistas: degradado, halo blanco arriba, aurora difuminada con líneas blancas (web) y burbujas
export function Fondo({ tono, burbujas }: Props) {
  const esMovil = useEsMovil();
  const f = fondos[tono];
  const capas = f.capas ?? capasPorDefecto(f.aurora);
  const alto = f.altoLienzo ?? 900;
  const lista = burbujas ?? (esMovil ? [] : burbujasWeb);

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.fondo, fondoCss(esMovil ? f.movil : f.web)]}
    >
      <View
        style={[
          styles.halo,
          fondoCss('radial-gradient(circle, rgba(255,255,255,0.95), rgba(255,255,255,0) 65%)'),
        ]}
      />
      {esMovil || capas.length === 0 ? null : (
        <Svg
          width="100%"
          height="100%"
          viewBox={`0 0 1440 ${alto}`}
          preserveAspectRatio="none"
          style={StyleSheet.absoluteFill}
        >
          <Defs>
            {capas.map((c, i) =>
              c.tipo === 'linea' && !c.difuso ? null : (
                <Fragment key={i}>
                  {/* El difuminado cubre todo el lienzo: así no se corta en bordes rectos */}
                  <Filter
                    id={`d${i}`}
                    filterUnits="userSpaceOnUse"
                    x={-400}
                    y={-400}
                    width={2240}
                    height={alto + 800}
                  >
                    <FeGaussianBlur stdDeviation={c.difuso ?? 0} />
                  </Filter>
                  {c.tipo === 'banda' ? (
                    <LinearGradient id={`g${i}`} x1="0" y1="0" x2="1" y2="0">
                      {c.stops.map(([o, color, op], k) => (
                        <Stop key={k} offset={o} stopColor={color} stopOpacity={op} />
                      ))}
                    </LinearGradient>
                  ) : null}
                </Fragment>
              ),
            )}
          </Defs>
          {capas.map((c, i) => {
            if (c.tipo === 'banda') {
              return (
                <Path
                  key={i}
                  d={c.d}
                  stroke={`url(#g${i})`}
                  strokeWidth={c.ancho}
                  fill="none"
                  filter={`url(#d${i})`}
                />
              );
            }
            if (c.tipo === 'circulo') {
              return (
                <Circle
                  key={i}
                  cx={c.cx}
                  cy={c.cy}
                  r={c.r}
                  fill={c.color}
                  opacity={c.opacidad}
                  filter={`url(#d${i})`}
                />
              );
            }
            return (
              <Path
                key={i}
                d={c.d}
                stroke="#FFFFFF"
                strokeOpacity={c.opacidad}
                strokeWidth={c.ancho}
                fill="none"
                filter={c.difuso ? `url(#d${i})` : undefined}
              />
            );
          })}
        </Svg>
      )}
      {lista.map((b, i) => (
        <Flotante
          key={i}
          amplitud={Math.max(10, b.tamano * 0.25)}
          deriva={i % 2 ? 8 : -8}
          duracion={3400 + b.tamano * 25}
          retraso={i * 700}
          style={[
            styles.burbuja,
            { width: b.tamano, height: b.tamano, borderRadius: b.tamano / 2, left: b.x, top: b.y },
            fondoCss(
              'radial-gradient(circle at 32% 28%, #FFFFFF 0%, rgba(255,255,255,0.6) 22%, rgba(220,235,225,0.25) 60%, rgba(255,255,255,0.4) 100%)',
            ),
          ]}
        />
      ))}
    </View>
  );
}

// Burbuja suelta (para ponerla encima del contenido)
export function BurbujaSuelta({
  tamano,
  style,
  flotar = true,
  indice,
}: {
  tamano: number;
  style?: object;
  // Flota (sube y baja despacio) salvo que se pida lo contrario; las chicas van más rápido
  flotar?: boolean;
  indice?: number;
}) {
  const estilo = [
    styles.burbuja,
    { width: tamano, height: tamano, borderRadius: tamano / 2 },
    fondoCss(
      'radial-gradient(circle at 32% 28%, #FFFFFF 0%, rgba(255,255,255,0.6) 22%, rgba(220,235,225,0.25) 60%, rgba(255,255,255,0.4) 100%)',
    ),
    style,
  ];
  if (!flotar) return <View pointerEvents="none" style={estilo} />;
  return (
    <Flotante
      pointerEvents="none"
      style={estilo}
      amplitud={Math.max(10, tamano * 0.3)}
      deriva={(indice ?? tamano) % 2 ? 8 : -8}
      duracion={3000 + tamano * 30}
      retraso={(indice ?? tamano % 5) * 600}
    />
  );
}

const styles = StyleSheet.create({
  fondo: { overflow: 'hidden' },
  halo: {
    position: 'absolute',
    left: -120,
    top: -140,
    width: 420,
    height: 420,
    borderRadius: 210,
    opacity: 0.6,
  },
  burbuja: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    boxShadow: 'inset -4px -6px 12px rgba(160, 190, 170, 0.2)',
    ...(Platform.OS === 'web' ? {} : { backgroundColor: 'rgba(255,255,255,0.35)' }),
  },
});
