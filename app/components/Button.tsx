import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { brillos, colors, fonts, vertical, type NombreBrillo, type NombreIcono } from '@/theme';
import { Brillo } from './Brillo';
import { Icono } from './Icono';

// primario: verde hoja · secundario/contorno: perla · peligro: rojo suave · peligroFuerte: rojo (confirmar)
// premium: dorado · azul: pizarra (admin) · rosa: guardar · cielo y lila: acciones de organizador y rutas
type Variante =
  | 'primario'
  | 'secundario'
  | 'contorno'
  | 'texto'
  | 'peligro'
  | 'peligroFuerte'
  | 'premium'
  | 'azul'
  | 'rosa'
  | 'cielo'
  | 'lila'
  | 'ambar';

const brilloDe: Record<Exclude<Variante, 'texto'>, NombreBrillo> = {
  primario: 'hoja',
  secundario: 'perla',
  contorno: 'perla',
  peligro: 'peligro',
  peligroFuerte: 'rojo',
  premium: 'dorado',
  azul: 'pizarra',
  rosa: 'rosa',
  cielo: 'cielo',
  lila: 'lila',
  ambar: 'ambar',
};

type Props = {
  titulo: string;
  onPress?: () => void;
  variante?: Variante;
  tamano?: 'md' | 'sm' | 'lg';
  cargando?: boolean;
  deshabilitado?: boolean;
  iconoDerecha?: NombreIcono | string;
  iconoIzquierda?: NombreIcono | string;
  colorIcono?: string;
  rellenoIcono?: string;
  style?: StyleProp<ViewStyle>;
};

// Nombres de Ionicons que todavía usan algunas pantallas → trazos de las vistas
const equivalentes: Record<string, NombreIcono> = {
  'arrow-forward': 'arrow',
  'arrow-back': 'back',
  'add': 'plus',
  'add-outline': 'plus',
  'trash-outline': 'trash',
  'create-outline': 'pen',
  'navigate-outline': 'pin',
  'map-outline': 'map',
  'heart-outline': 'heart',
  'heart': 'heart',
  'bookmark-outline': 'plan',
  'refresh': 'retry',
  'checkmark': 'check',
  'search-outline': 'search',
  'eye-outline': 'eye',
  'eye-off-outline': 'eyeoff',
  'log-out-outline': 'logout',
  'star-outline': 'crown',
  'sparkles-outline': 'spark',
};

function nombreIcono(n: string): NombreIcono {
  return (equivalentes[n] ?? n) as NombreIcono;
}

export function Button({
  titulo,
  onPress,
  variante = 'primario',
  tamano = 'md',
  cargando = false,
  deshabilitado = false,
  iconoDerecha,
  iconoIzquierda,
  colorIcono,
  rellenoIcono,
  style,
}: Props) {
  const inactivo = deshabilitado || cargando;
  const b = variante === 'texto' ? null : brillos[brilloDe[variante]];
  const color = b ? b.texto : colors.primario;
  const tIcono = tamano === 'sm' ? 14 : 17;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactivo}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactivo, busy: cargando }}
      style={({ pressed }) => [
        styles.base,
        styles[tamano],
        b && [vertical(b.arriba, b.abajo), { backgroundColor: b.abajo, boxShadow: `0px ${tamano === 'sm' ? 3 : 8}px ${tamano === 'sm' ? 8 : 16}px ${b.sombra}` }],
        (variante === 'secundario' || variante === 'contorno') && styles.perla,
        variante === 'texto' && styles.texto,
        pressed && styles.presionado,
        deshabilitado && styles.deshabilitado,
        style,
      ]}
    >
      {b ? <Brillo /> : null}
      <View style={styles.fila}>
        {cargando ? (
          <ActivityIndicator color={color} />
        ) : (
          <>
            {iconoIzquierda ? (
              <Icono nombre={nombreIcono(iconoIzquierda)} tamano={tIcono} color={colorIcono ?? color} relleno={rellenoIcono} grosor={2.3} />
            ) : null}
            <Text style={[styles.textoBoton, tamano === 'sm' && styles.textoSm, tamano === 'lg' && styles.textoLg, { color }]}>
              {titulo}
            </Text>
            {iconoDerecha ? (
              <Icono nombre={nombreIcono(iconoDerecha)} tamano={tIcono} color={colorIcono ?? color} grosor={2.3} />
            ) : null}
          </>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  md: { minHeight: 48, paddingHorizontal: 22, paddingVertical: 11 },
  lg: { minHeight: 52, paddingHorizontal: 26, paddingVertical: 13 },
  sm: { minHeight: 32, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1.5 },
  perla: { borderColor: '#EFE3E1' },
  texto: { borderWidth: 0, paddingHorizontal: 8, overflow: 'visible' },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  textoBoton: { fontFamily: fonts.extrabold, fontSize: 14.5, lineHeight: 19 },
  textoSm: { fontSize: 12, lineHeight: 16 },
  textoLg: { fontSize: 15.5, lineHeight: 20 },
  presionado: { transform: [{ scale: 0.98 }] },
  deshabilitado: { opacity: 0.55 },
});
