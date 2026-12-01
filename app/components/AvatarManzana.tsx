import { Pressable, StyleSheet, View } from 'react-native';
import { fondoCss } from '@/theme';

type Props = { tamano?: number; onPress?: () => void; anillo?: boolean };

// Perfil con forma de manzana roja y la figura de persona (como en las vistas)
export function AvatarManzana({ tamano = 52, onPress, anillo = false }: Props) {
  const k = tamano / 52;
  const contenido = (
    <View style={{ width: 52, height: 50, transform: [{ scale: k }] }}>
      <View style={[styles.lobulo, { left: 2 }, fondoCss('radial-gradient(circle at 40% 30%, #FF9A92 0%, #E8463D 45%, #A8231D 100%)')]} />
      <View style={[styles.lobulo, { right: 2 }, fondoCss('radial-gradient(circle at 55% 30%, #FF9A92 0%, #E8463D 45%, #A8231D 100%)')]} />
      <View style={styles.tallo} />
      <View style={[styles.hoja, fondoCss('linear-gradient(160deg, #D4F59C, #5FAE2C)')]} />
      <View style={styles.reflejo} />
      <View style={[styles.cabeza, fondoCss('radial-gradient(circle at 35% 30%, #FFFFFF, #FFE6E3 60%, #F6C3BE)')]} />
      <View style={[styles.cuerpo, fondoCss('radial-gradient(circle at 40% 20%, #FFFFFF, #FFE6E3 60%, #F6C3BE)')]} />
    </View>
  );
  const marco = [
    styles.marco,
    { width: tamano, height: tamano * 0.96 },
    anillo && styles.anillo,
  ];
  if (!onPress) return <View style={marco}>{contenido}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel="Ir a mi perfil" style={marco}>
      {contenido}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  marco: {
    alignItems: 'center',
    justifyContent: 'center',
    filter: 'drop-shadow(0px 5px 8px rgba(168, 35, 29, 0.35))',
  },
  anillo: {
    borderRadius: 999,
    outlineWidth: 3,
    outlineColor: '#8EC94F',
    outlineStyle: 'solid',
    outlineOffset: 3,
  },
  lobulo: {
    position: 'absolute',
    top: 6,
    width: 32,
    height: 41,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 17,
    backgroundColor: '#E8463D',
  },
  tallo: {
    position: 'absolute',
    left: 25,
    top: 0,
    width: 3,
    height: 10,
    borderRadius: 3,
    backgroundColor: '#7A4A2A',
    transform: [{ rotate: '8deg' }],
  },
  hoja: {
    position: 'absolute',
    left: 27,
    top: -2,
    width: 15,
    height: 9,
    borderTopRightRadius: 12,
    borderBottomLeftRadius: 12,
    backgroundColor: '#5FAE2C',
    transform: [{ rotate: '-18deg' }],
  },
  reflejo: {
    position: 'absolute',
    left: 9,
    top: 11,
    width: 13,
    height: 9,
    borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.75)',
    transform: [{ rotate: '-25deg' }],
  },
  cabeza: {
    position: 'absolute',
    left: 21,
    top: 17,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#FFE6E3',
  },
  cuerpo: {
    position: 'absolute',
    left: 16,
    top: 29,
    width: 20,
    height: 12,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    backgroundColor: '#FFE6E3',
  },
});
