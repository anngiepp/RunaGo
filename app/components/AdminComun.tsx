import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { fonts, vertical, vidrio } from '@/theme';
import { Icono } from './Icono';
import { Titulo } from './Titulo';

// Piezas compartidas del panel de administración: encabezado, buscador, tabla y paginación

export function EncabezadoAdmin({ texto, acento, detalle, derecha }: { texto: string; acento: string; detalle?: string; derecha?: ReactNode }) {
  return (
    <View style={styles.encabezado}>
      <View style={styles.flex}>
        <Titulo texto={texto} acento={acento} color="pizarra" tamano={46} />
        {detalle ? <Text style={styles.detalle}>{detalle}</Text> : null}
      </View>
      {derecha}
    </View>
  );
}

export function BuscadorAdmin({ valor, onCambiar, placeholder }: { valor: string; onCambiar: (v: string) => void; placeholder: string }) {
  return (
    <View style={[styles.buscador, vidrio]}>
      <Icono nombre="search" tamano={18} color="#E58A2B" />
      <TextInput
        value={valor}
        onChangeText={onCambiar}
        placeholder={placeholder}
        placeholderTextColor="#9A8893"
        autoCapitalize="none"
        accessibilityLabel={placeholder}
        style={[styles.campo, { outlineStyle: 'none' } as object]}
      />
    </View>
  );
}

export function CabeceraTabla({ columnas }: { columnas: { texto: string; flex: number; derecha?: boolean }[] }) {
  return (
    <View style={styles.cabecera}>
      {columnas.map((c) => (
        <Text key={c.texto} style={[styles.columna, { flex: c.flex }, c.derecha && styles.derecha]}>
          {c.texto}
        </Text>
      ))}
    </View>
  );
}

export const POR_PAGINA = 9;

export function Paginacion({ total, pagina, onCambiar }: { total: number; pagina: number; onCambiar: (p: number) => void }) {
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const desde = total === 0 ? 0 : (pagina - 1) * POR_PAGINA + 1;
  const hasta = Math.min(total, pagina * POR_PAGINA);
  const numeros = Array.from({ length: paginas }, (_, i) => i + 1).filter((n) => n === 1 || n === paginas || Math.abs(n - pagina) <= 1);
  return (
    <View style={styles.paginacion}>
      <Text style={styles.mostrando}>
        Mostrando {desde}–{hasta} de {total}
      </Text>
      {paginas > 1 ? (
        <View style={styles.numeros}>
          {numeros.map((n, i) => (
            <View key={n} style={styles.numeros}>
              {i > 0 && n - numeros[i - 1] > 1 ? <Text style={styles.puntos}>…</Text> : null}
              <Pressable
                onPress={() => onCambiar(n)}
                accessibilityRole="button"
                accessibilityLabel={`Página ${n}`}
                style={[styles.numero, n === pagina ? vertical('#D6F2A6', '#8EC94F') : null]}
              >
                <Text style={[styles.textoNumero, n === pagina && styles.textoActivo]}>{n}</Text>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export const estilosTabla = StyleSheet.create({
  tabla: { borderRadius: 30, paddingVertical: 18, paddingHorizontal: 12, gap: 8 },
  fila: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 18, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.65)' },
  apagada: { opacity: 0.55 },
  principal: { fontFamily: fonts.extrabold, fontSize: 14, color: '#3A2E39' },
  secundario: { fontFamily: fonts.semibold, fontSize: 12, color: '#7A6874', marginTop: 2 },
  celda: { fontFamily: fonts.bold, fontSize: 13, color: '#3A2E39' },
  celdaSuave: { fontFamily: fonts.semibold, fontSize: 13, color: '#7A6874' },
});

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  encabezado: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
  detalle: { fontFamily: fonts.semibold, fontSize: 14, color: '#7A6874', marginTop: 4 },
  buscador: { flexDirection: 'row', alignItems: 'center', gap: 10, width: 320, paddingVertical: 12, paddingHorizontal: 18, borderRadius: 999 },
  campo: { flex: 1, minWidth: 0, fontFamily: fonts.semibold, fontSize: 13.5, color: '#3A2E39' },
  cabecera: { flexDirection: 'row', paddingHorizontal: 30, paddingTop: 4, paddingBottom: 4 },
  columna: { fontFamily: fonts.extrabold, fontSize: 11.5, letterSpacing: 1, color: '#9A8893' },
  derecha: { textAlign: 'right' },
  paginacion: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 8 },
  mostrando: { fontFamily: fonts.semibold, fontSize: 13, color: '#7A6874' },
  numeros: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  numero: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.8)', borderWidth: 1.5, borderColor: '#FFFFFF' },
  textoNumero: { fontFamily: fonts.extrabold, fontSize: 13, color: '#3A2E39' },
  textoActivo: { color: '#2E4A12' },
  puntos: { fontFamily: fonts.extrabold, fontSize: 13, color: '#9A8893' },
});
