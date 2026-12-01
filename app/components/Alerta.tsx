import { StyleSheet, Text, View } from 'react-native';
import { fonts, vertical } from '@/theme';
import { Brillo } from './Brillo';
import { Icono } from './Icono';

type Props = {
  mensaje: string;
  tipo?: 'error' | 'exito' | 'aviso';
  titulo?: string;
};

const estilos = {
  error: { degradado: ['#FFF0EE', '#FDE0DC'], icono: ['#F58A82', '#D9483F'], titulo: '#9A2A20', texto: '#7A3A33', nombre: 'alert' },
  exito: { degradado: ['#F6FDEA', '#E2F4C9'], icono: ['#A8DC6C', '#5EA832'], titulo: '#2E4A12', texto: '#3C5E1A', nombre: 'check' },
  aviso: { degradado: ['#FFF6DC', '#FFE7A8'], icono: ['#FFD76B', '#E6A21F'], titulo: '#5A3D00', texto: '#7A5A10', nombre: 'info' },
} as const;

// Aviso de las vistas: caja con degradado suave, borde blanco y un cuadrito de color con su ícono
export function Alerta({ mensaje, tipo = 'error', titulo }: Props) {
  const e = estilos[tipo];
  return (
    <View
      style={[styles.alerta, vertical(e.degradado[0], e.degradado[1])]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <View style={[styles.icono, vertical(e.icono[0], e.icono[1])]}>
        <Brillo />
        <Icono nombre={e.nombre} tamano={16} color="#FFFFFF" grosor={2.6} />
      </View>
      <View style={styles.textos}>
        {titulo ? <Text style={[styles.titulo, { color: e.titulo }]}>{titulo}</Text> : null}
        <Text style={[titulo ? styles.texto : styles.textoSolo, { color: titulo ? e.texto : e.titulo }]}>{mensaje}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  alerta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    boxShadow: '0px 6px 14px rgba(217, 72, 63, 0.12)',
  },
  icono: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  textos: { flex: 1, gap: 2 },
  titulo: { fontFamily: fonts.extrabold, fontSize: 13 },
  texto: { fontFamily: fonts.semibold, fontSize: 11.5, lineHeight: 16 },
  textoSolo: { fontFamily: fonts.bold, fontSize: 12.5, lineHeight: 17 },
});
