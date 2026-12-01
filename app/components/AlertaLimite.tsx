import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { fonts, vertical, vidrio } from '@/theme';
import { Brillo } from './Brillo';
import { Button } from './Button';
import { Icono } from './Icono';

// Cuando el plan no alcanza: la corona dorada, el mensaje de la API y el botón para mejorar el plan
export function AlertaLimite({ mensaje, organizador = false }: { mensaje: string; organizador?: boolean }) {
  return (
    <View style={[styles.caja, vidrio]}>
      <View style={[styles.corona, organizador ? vertical('#E3F1FB', '#8FC6EA') : vertical('#FFF1C4', '#F5C84A')]}>
        <Brillo />
        <Icono nombre={organizador ? 'mega' : 'crown'} tamano={30} color="#3A2E39" grosor={1.9} />
      </View>
      <Text style={styles.titulo}>
        Llegaste al límite de tu <Text style={{ color: organizador ? '#2F86C0' : '#E6A21F' }}>plan</Text>
      </Text>
      <Text style={styles.texto}>{mensaje}</Text>
      <Button
        titulo="Mejorar plan"
        variante={organizador ? 'primario' : 'premium'}
        iconoIzquierda="crown"
        onPress={() => router.push('/membresia')}
        style={styles.boton}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  caja: { borderRadius: 26, padding: 18, alignItems: 'center', gap: 8 },
  corona: {
    width: 76,
    height: 76,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    boxShadow: '0px 14px 24px rgba(80, 100, 130, 0.18)',
  },
  titulo: { fontFamily: fonts.extrabold, fontSize: 19, color: '#3A2E39', textAlign: 'center', marginTop: 6 },
  texto: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 18, color: '#7A6874', textAlign: 'center' },
  boton: { alignSelf: 'stretch', marginTop: 6 },
});
