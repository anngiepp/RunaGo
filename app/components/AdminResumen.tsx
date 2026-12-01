import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { useEsMovil } from '@/hooks/useEsMovil';
import { fechaCorta, soles } from '@/lib/formato';
import { obtenerResumen } from '@/services/admin';
import { colors, spacing, text } from '@/theme';
import type { ResumenAdmin } from '@/types';
import { Alerta } from './Alerta';
import { Button } from './Button';
import { Card } from './Card';
import { Cargando } from './Cargando';

type Tarjeta = {
  titulo: string;
  valor: string;
  detalle: string;
  icono: keyof typeof Ionicons.glyphMap;
};

export function AdminResumen() {
  const esMovil = useEsMovil();
  const [resumen, setResumen] = useState<ResumenAdmin>();
  const [error, setError] = useState('');

  const cargar = useCallback(() => {
    obtenerResumen()
      .then((datos) => {
        setResumen(datos);
        setError('');
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  if (!resumen) {
    return error ? (
      <View style={styles.estado}>
        <Alerta mensaje={error} />
        <Button titulo="Reintentar" variante="contorno" onPress={cargar} />
      </View>
    ) : (
      <View style={styles.estado}>
        <Cargando mensaje="Cargando el resumen..." />
      </View>
    );
  }

  const { usuarios, eventos, membresias, ingresosDelMes } = resumen;
  const tarjetas: Tarjeta[] = [
    {
      titulo: 'Usuarios',
      valor: String(usuarios.total),
      detalle: `${usuarios.EXPLORADOR} exploradores · ${usuarios.ORGANIZADOR} organizadores · ${usuarios.ADMIN} admin · ${usuarios.desactivados} desactivados`,
      icono: 'people-outline',
    },
    {
      titulo: 'Eventos publicados',
      valor: String(eventos.publicados),
      detalle: `Próximos y visibles · ${eventos.ocultos} ocultos por administración`,
      icono: 'calendar-outline',
    },
    {
      titulo: 'Membresías activas',
      valor: String(membresias.total),
      detalle: `Premium ${membresias.EXPLORADOR_PREMIUM} · Básico ${membresias.ORGANIZADOR_BASICO} · Pro ${membresias.ORGANIZADOR_PRO}`,
      icono: 'ribbon-outline',
    },
    {
      titulo: 'Ingresos del mes',
      valor: soles(ingresosDelMes.total),
      detalle: `${ingresosDelMes.pagos} ${ingresosDelMes.pagos === 1 ? 'pago' : 'pagos'} desde el ${fechaCorta(ingresosDelMes.desde)}`,
      icono: 'cash-outline',
    },
  ];

  return (
    <View style={styles.contenedor}>
      <View style={styles.aviso}>
        <Ionicons name="information-circle-outline" size={20} color={colors.turquesa} />
        <Text style={[text.cuerpo, styles.flex]}>
          Ingresos simulados de prueba: son pagos de prueba, no se cobró dinero real.
        </Text>
      </View>
      <View style={styles.grilla}>
        {tarjetas.map((tarjeta) => (
          <Card
            key={tarjeta.titulo}
            style={[styles.tarjeta, { width: esMovil ? '100%' : '48.5%' }]}
          >
            <View style={styles.fila}>
              <Ionicons name={tarjeta.icono} size={20} color={colors.primario} />
              <Text style={text.etiqueta}>{tarjeta.titulo}</Text>
            </View>
            <Text style={styles.valor}>{tarjeta.valor}</Text>
            <Text style={text.cuerpoSm}>{tarjeta.detalle}</Text>
          </Card>
        ))}
      </View>
      <Button titulo="Actualizar" variante="texto" iconoDerecha="refresh" onPress={cargar} />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    gap: spacing.md,
  },
  estado: {
    minHeight: 200,
    justifyContent: 'center',
    gap: spacing.md,
  },
  aviso: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.turquesa,
    backgroundColor: colors.mentaSuave,
  },
  flex: {
    flex: 1,
  },
  grilla: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  tarjeta: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  valor: {
    ...text.tituloLg,
    color: colors.texto,
  },
});
