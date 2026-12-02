import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { fechaCorta, miles, soles } from '@/lib/formato';
import { obtenerResumen } from '@/services/admin';
import { fonts, vertical, vidrio, type NombreIcono } from '@/theme';
import type { ResumenAdmin } from '@/types';
import { EncabezadoAdmin } from './AdminComun';
import { Alerta } from './Alerta';
import { Brillo } from './Brillo';
import { Button } from './Button';
import { Cargando } from './Cargando';
import { Icono } from './Icono';
import type { SeccionAdmin } from './PanelAdmin';
import { TituloSeccion } from './Titulo';
import { Aparecer } from './Animaciones';

type Parte = { etiqueta: string; valor: number; color: string };

function Barra({ partes }: { partes: Parte[] }) {
  const total = partes.reduce((s, p) => s + p.valor, 0);
  return (
    <View style={styles.barra}>
      {partes.map((p) =>
        p.valor > 0 ? <View key={p.etiqueta} style={[styles.tramo, { flex: p.valor / Math.max(total, 1), backgroundColor: p.color }]} /> : null,
      )}
    </View>
  );
}

function Leyenda({ partes, conPorcentaje = false }: { partes: Parte[]; conPorcentaje?: boolean }) {
  const total = partes.reduce((s, p) => s + p.valor, 0);
  return (
    <View style={styles.leyenda}>
      {partes.map((p) => (
        <View key={p.etiqueta} style={styles.filaLeyenda}>
          <View style={[styles.punto, { backgroundColor: p.color }]} />
          <Text style={styles.etiqueta}>{p.etiqueta}</Text>
          <Text style={styles.valorLeyenda}>
            {miles(p.valor)}
            {conPorcentaje && total > 0 ? ` · ${Math.round((p.valor / total) * 100)}%` : ''}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function AdminResumen({ onIr }: { onIr: (s: SeccionAdmin) => void }) {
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

  const encabezado = (
    <EncabezadoAdmin
      texto="Resumen de"
      acento="RunaGo"
      detalle="Así va la comunidad"
      derecha={<Button titulo="Actualizar" variante="secundario" tamano="sm" iconoIzquierda="retry" onPress={cargar} />}
    />
  );

  if (!resumen) {
    return (
      <>
        {encabezado}
        <View style={styles.estado}>
          {error ? (
            <>
              <Alerta mensaje={error} />
              <Button titulo="Reintentar" variante="secundario" iconoIzquierda="retry" onPress={cargar} />
            </>
          ) : (
            <Cargando mensaje="Cargando el resumen..." />
          )}
        </View>
      </>
    );
  }

  const { usuarios, eventos, membresias, ingresosDelMes } = resumen;
  const tarjetas: { icono: NombreIcono; degradado: [string, string]; valor: string; titulo: string; detalle: string; etiqueta?: string }[] = [
    {
      icono: 'users',
      degradado: ['#E6F3FC', '#8FC6EA'],
      valor: miles(usuarios.total),
      titulo: 'Usuarios',
      detalle: `${miles(usuarios.EXPLORADOR)} exploradores · ${miles(usuarios.ORGANIZADOR)} organizadores`,
      etiqueta: usuarios.desactivados > 0 ? `${usuarios.desactivados} desactivados` : undefined,
    },
    {
      icono: 'cal',
      degradado: ['#FDE6EE', '#EE9FBD'],
      valor: miles(eventos.publicados + eventos.ocultos),
      titulo: 'Eventos',
      detalle: `${eventos.publicados} publicados · ${eventos.ocultos} ocultos`,
    },
    {
      icono: 'crown',
      degradado: ['#FFF1C4', '#F5C84A'],
      valor: String(membresias.total),
      titulo: 'Membresías activas',
      detalle: `${membresias.EXPLORADOR_PREMIUM} Premium · ${membresias.ORGANIZADOR_BASICO} Básico · ${membresias.ORGANIZADOR_PRO} Pro`,
    },
    {
      icono: 'coin',
      degradado: ['#E3F7F1', '#7FCFB8'],
      valor: soles(ingresosDelMes.total),
      titulo: 'Ingresos simulados',
      detalle: `${ingresosDelMes.pagos} ${ingresosDelMes.pagos === 1 ? 'pago' : 'pagos'} desde el ${fechaCorta(ingresosDelMes.desde)}`,
      etiqueta: 'Simulado',
    },
  ];
  const roles: Parte[] = [
    { etiqueta: 'Exploradores', valor: usuarios.EXPLORADOR, color: '#7FC0EA' },
    { etiqueta: 'Organizadores', valor: usuarios.ORGANIZADOR, color: '#B49AF0' },
    { etiqueta: 'Administradores', valor: usuarios.ADMIN, color: '#3F5D82' },
  ];
  const planes: Parte[] = [
    { etiqueta: 'Premium', valor: membresias.EXPLORADOR_PREMIUM, color: '#F5C84A' },
    { etiqueta: 'Básico', valor: membresias.ORGANIZADOR_BASICO, color: '#6FB4E6' },
    { etiqueta: 'Pro', valor: membresias.ORGANIZADOR_PRO, color: '#D9A13A' },
  ];
  const estados: Parte[] = [
    { etiqueta: 'Publicados', valor: eventos.publicados, color: '#8EC94F' },
    { etiqueta: 'Ocultos por administración', valor: eventos.ocultos, color: '#F2A5A0' },
  ];

  return (
    <>
      {encabezado}
      <View style={styles.kpis}>
        {tarjetas.map((t, i) => (
          <Aparecer key={t.titulo} visible retraso={i * 90} style={styles.celdaKpi}>
          <View style={[styles.kpi, vidrio]}>
            <View style={styles.filaKpi}>
              <View style={[styles.icono, vertical(t.degradado[0], t.degradado[1])]}>
                <Brillo />
                <Icono nombre={t.icono} tamano={20} color="#2F2A3A" />
              </View>
              {t.etiqueta ? (
                <View style={[styles.pastilla, t.etiqueta === 'Simulado' ? styles.pastillaDorada : styles.pastillaRoja]}>
                  <Text style={[styles.textoPastilla, t.etiqueta === 'Simulado' ? styles.textoDorado : styles.textoRojo]}>{t.etiqueta}</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.valor}>{t.valor}</Text>
            <Text style={styles.tituloKpi}>{t.titulo}</Text>
            <Text style={styles.detalle}>{t.detalle}</Text>
          </View>
          </Aparecer>
        ))}
      </View>
      <View style={styles.filas}>
        <View style={[styles.caja, vidrio]}>
          <TituloSeccion texto="Usuarios por rol" />
          <Barra partes={roles} />
          <Leyenda partes={roles} conPorcentaje />
        </View>
        <View style={[styles.caja, vidrio]}>
          <TituloSeccion texto="Membresías activas" />
          <Barra partes={planes} />
          <Leyenda partes={planes} />
          <Text style={styles.nota}>Los pagos son de prueba: no se cobró dinero real.</Text>
        </View>
      </View>
      <View style={[styles.caja, vidrio]}>
        <TituloSeccion
          texto="Eventos para revisar"
          derecha={
            <Text style={styles.enlace} onPress={() => onIr('eventos')}>
              Ver todos los eventos →
            </Text>
          }
        />
        <Barra partes={estados} />
        <Leyenda partes={estados} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  estado: { minHeight: 220, justifyContent: 'center', gap: 12 },
  kpis: { flexDirection: 'row', gap: 16 },
  celdaKpi: { flex: 1, minWidth: 0 },
  kpi: { flex: 1, borderRadius: 28, padding: 18, gap: 2 },
  filaKpi: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 },
  icono: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 2, borderColor: '#FFFFFF' },
  pastilla: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999 },
  pastillaDorada: { backgroundColor: '#FFF0C2' },
  pastillaRoja: { backgroundColor: '#FBE3E0' },
  textoPastilla: { fontFamily: fonts.extrabold, fontSize: 11 },
  textoDorado: { color: '#6B4A00' },
  textoRojo: { color: '#9A2A20' },
  valor: { fontFamily: fonts.extrabold, fontSize: 28, color: '#3A2E39', letterSpacing: -0.5 },
  tituloKpi: { fontFamily: fonts.extrabold, fontSize: 13.5, color: '#7A6874' },
  detalle: { fontFamily: fonts.semibold, fontSize: 12, color: '#3A2E39', marginTop: 6 },
  filas: { flexDirection: 'row', gap: 16 },
  caja: { flex: 1, borderRadius: 30, padding: 22, gap: 16 },
  barra: { flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden', backgroundColor: 'rgba(230,236,243,0.9)', borderWidth: 2, borderColor: '#FFFFFF' },
  tramo: { height: '100%' },
  leyenda: { gap: 10 },
  filaLeyenda: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  punto: { width: 10, height: 10, borderRadius: 5 },
  etiqueta: { flex: 1, fontFamily: fonts.bold, fontSize: 13.5, color: '#3A2E39' },
  valorLeyenda: { fontFamily: fonts.extrabold, fontSize: 13.5, color: '#3A2E39' },
  nota: { fontFamily: fonts.semibold, fontSize: 12, color: '#7A6874' },
  enlace: { marginLeft: 'auto', fontFamily: fonts.extrabold, fontSize: 13.5, color: '#4E8A2A' },
});
