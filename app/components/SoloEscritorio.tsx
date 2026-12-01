import { StyleSheet, Text, View } from 'react-native';
import { fonts, vertical, vidrio } from '@/theme';
import { Brillo } from './Brillo';
import { Icono } from './Icono';
import { Logo } from './Logo';
import { Screen } from './Screen';

// La administración no tiene versión para celular: solo se usa en una computadora
export function SoloEscritorio({ children }: { children?: React.ReactNode }) {
  return (
    <Screen tono="plata" centrado anchoMaximo={420} bordes={['top', 'bottom']} estiloContenido={styles.contenido}>
      <View style={styles.logo}>
        <Logo />
      </View>
      <View style={[styles.tarjeta, vidrio]}>
        <View style={[styles.icono, vertical('#EEF2F7', '#9FB4CF')]}>
          <Brillo />
          <Icono nombre="grid" tamano={26} color="#2B4566" />
        </View>
        <Text style={styles.titulo}>Abre la administración en una computadora</Text>
        <Text style={styles.texto}>
          El panel de administración solo está disponible en la versión web, en una pantalla de escritorio.
        </Text>
        {children}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  contenido: { paddingHorizontal: 18, gap: 18 },
  logo: { alignItems: 'center' },
  tarjeta: { borderRadius: 28, padding: 24, gap: 12, alignItems: 'center' },
  icono: { width: 62, height: 62, borderRadius: 20, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 2, borderColor: '#FFFFFF', boxShadow: '0px 8px 18px rgba(60,90,130,0.22)' },
  titulo: { fontFamily: fonts.extrabold, fontSize: 19, color: '#3A2E39', textAlign: 'center' },
  texto: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 19, color: '#7A6874', textAlign: 'center' },
});
