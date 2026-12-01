import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { fonts, vertical, type NombreAcento, type NombreIcono } from '@/theme';
import { Brillo } from './Brillo';
import { Icono } from './Icono';
import { Titulo } from './Titulo';

type Props = {
  icono: NombreIcono;
  texto: string;
  acento: string;
  color?: NombreAcento;
  mensaje?: string;
  degradado?: [string, string];
  children?: ReactNode;
};

// Estado de las vistas (error, vacío, sesión vencida): mosaico grande, título con acento y acciones
export function EstadoVista({ icono, texto, acento, color = 'rojo', mensaje, degradado = ['#F4F7FA', '#B9C6D4'], children }: Props) {
  return (
    <View style={styles.estado}>
      <View style={[styles.mosaico, vertical(degradado[0], degradado[1])]}>
        <Brillo />
        <Icono nombre={icono} tamano={50} color="#3A2E39" grosor={2} />
      </View>
      <Titulo texto={texto} acento={acento} color={color} tamano={24} style={styles.centrado} />
      {mensaje ? <Text style={styles.mensaje}>{mensaje}</Text> : null}
      {children ? <View style={styles.acciones}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  estado: { minHeight: 380, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 24 },
  mosaico: { width: 120, height: 120, borderRadius: 38, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 3, borderColor: '#FFFFFF', boxShadow: '0px 16px 30px rgba(90,100,130,0.2)', marginBottom: 12 },
  centrado: { textAlign: 'center' },
  mensaje: { fontFamily: fonts.semibold, fontSize: 13.5, lineHeight: 20, color: '#7A6874', textAlign: 'center', maxWidth: 340 },
  acciones: { gap: 10, marginTop: 10, alignItems: 'center' },
});
