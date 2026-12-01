import { StyleSheet, Text, View } from 'react-native';
import { estiloDeCategoria } from '@/lib/categorias';
import { fonts, vertical, type NombreIcono } from '@/theme';
import { Icono } from './Icono';

type Estilo = { fondo: string; texto: string; icono?: NombreIcono; degradado?: [string, string] };

// Etiqueta pastel. El color sale del texto: categoría, estado o plan
function estiloDe(texto: string): Estilo {
  const t = texto.toLowerCase();
  if (t === 'hoy') return { fondo: '#D9483F', texto: '#FFFFFF', degradado: ['#F58A82', '#D9483F'] };
  if (t.startsWith('oculto')) return { fondo: '#FBD9D4', texto: '#9A2A20', icono: 'eyeoff' };
  if (t === 'desactivado' || t === 'desactivada') return { fondo: '#FBD9D4', texto: '#9A2A20' };
  if (t === 'publicado' || t === 'visible' || t === 'activo' || t === 'activa') return { fondo: '#D3EFDF', texto: '#1E5E3E', icono: 'check' };
  if (t === 'borrador') return { fondo: '#EEF1F4', texto: '#33475B', icono: 'pen' };
  if (t.startsWith('un día')) return { fondo: '#D6F0EC', texto: '#1F6F63', icono: 'sun' };
  if (t.startsWith('semana')) return { fondo: '#E6DAFA', texto: '#4B2F86', icono: 'week' };
  if (t.includes('premium') || t === 'pro') return { fondo: '#FFE8A3', texto: '#6B4A00', degradado: ['#FFF1C4', '#F5C84A'], icono: 'crown' };
  if (t.startsWith('plan') || t === 'gratuito' || t === 'ya pasó' || t === 'tu plan actual') return { fondo: '#EEF1F4', texto: '#33475B' };
  if (t === 'explorador') return { fondo: '#D6F0EC', texto: '#1F6F63', icono: 'compass' };
  if (t === 'organizador' || t === 'básico') return { fondo: '#E3F1FB', texto: '#1F4F73', icono: t === 'organizador' ? 'mega' : undefined };
  if (t === 'administrador' || t === 'admin') return { fondo: '#E2E8EE', texto: '#2B4566', icono: 'shield' };
  const c = estiloDeCategoria(texto);
  return { fondo: c.fondo, texto: c.texto };
}

export function Insignia({ texto, centrada = false, chica = false }: { texto: string; centrada?: boolean; chica?: boolean }) {
  const e = estiloDe(texto);
  return (
    <View
      style={[
        styles.insignia,
        chica && styles.chica,
        { backgroundColor: e.fondo },
        e.degradado && vertical(e.degradado[0], e.degradado[1]),
        centrada && styles.centrada,
      ]}
    >
      {e.icono ? <Icono nombre={e.icono} tamano={chica ? 11 : 12} color={e.texto} grosor={2.4} /> : null}
      <Text style={[styles.texto, chica && styles.textoChico, { color: e.texto }]}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  insignia: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    boxShadow: '0px 3px 6px rgba(0, 0, 0, 0.08)',
  },
  chica: { paddingVertical: 2, paddingHorizontal: 8 },
  centrada: { alignSelf: 'center' },
  texto: { fontFamily: fonts.extrabold, fontSize: 11, lineHeight: 15 },
  textoChico: { fontSize: 9.5, lineHeight: 13 },
});
