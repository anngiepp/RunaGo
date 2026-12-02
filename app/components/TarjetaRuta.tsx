import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { fechaCorta } from '@/lib/formato';
import { fonts, vidrio } from '@/theme';
import type { TipoRuta } from '@/types';
import { TarjetaViva } from './Animaciones';
import { Icono } from './Icono';
import { Insignia } from './Insignia';
import { PortadaEvento } from './PortadaEvento';

type Parada = {
  id: number;
  titulo: string;
  fechaInicio: string;
  distrito: string;
  categoria?: { nombre: string };
  imagenUrl?: string | null;
};

type Props = {
  nombre: string;
  subtitulo: string;
  paradas: Parada[];
  totalEventos: number;
  tipo: TipoRuta;
  dias: number;
  guardadas?: number;
  esGuardada?: boolean;
  motivo?: string;
  creadaPor?: string; // "RunaGo" o el nombre del organizador
  deOrganizador?: boolean;
  minutosTotales?: number;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  compacta?: boolean; // fila con una foto (las rutas que siguen en el celular)
  altoFotos?: number;
  indice?: number; // posición en la lista: las tarjetas entran una tras otra
};

// Etiqueta "Un día" (turquesa con sol) o "Semana" (lila con calendario)
export function EtiquetaDuracion({ tipo, chica = true }: { tipo: TipoRuta; chica?: boolean }) {
  return <Insignia texto={tipo === 'UN_DIA' ? 'Un día' : 'Semana'} chica={chica} />;
}

function Marcador({ guardada }: { guardada: boolean }) {
  return (
    <View
      style={[styles.marcador, guardada ? styles.marcadorActivo : vidrio]}
      accessibilityLabel={guardada ? 'Ruta guardada' : 'Ruta sin guardar'}
    >
      <Icono nombre="plan" tamano={15} color={guardada ? '#FFFFFF' : '#D9483F'} relleno={guardada ? '#FFFFFF' : 'none'} />
    </View>
  );
}

// Quién armó la ruta: el algoritmo de RunaGo (lila) o un organizador (azul)
export function Autor({ creadaPor, deOrganizador, sobreFoto }: { creadaPor: string; deOrganizador?: boolean; sobreFoto?: boolean }) {
  return (
    <View style={[styles.autor, deOrganizador ? styles.autorOrganizador : styles.autorRunaGo, sobreFoto && styles.sombraAutor]}>
      <Icono nombre={deOrganizador ? 'mega' : 'spark'} tamano={12} color={deOrganizador ? '#1F4F73' : '#4B2F86'} grosor={2.3} />
      <Text style={[styles.textoAutor, { color: deOrganizador ? '#1F4F73' : '#4B2F86' }]} numberOfLines={1}>
        {deOrganizador ? `Por ${creadaPor}` : creadaPor}
      </Text>
    </View>
  );
}

// Tarjeta de ruta de las vistas: collage de fotos (o del color de cada categoría), duración y datos rápidos
export function TarjetaRuta({
  nombre,
  subtitulo,
  paradas,
  totalEventos,
  tipo,
  dias,
  esGuardada,
  motivo,
  creadaPor,
  deOrganizador,
  minutosTotales,
  onPress,
  style,
  compacta = false,
  indice = 0,
  altoFotos = 150,
}: Props) {
  const fotos = paradas.slice(0, 3);
  const categorias = Array.from(new Set(paradas.map((p) => p.categoria?.nombre).filter(Boolean))).slice(0, 2) as string[];
  const datos = (
    <View style={styles.datos}>
      <View style={styles.dato}>
        <Icono nombre="stop" tamano={13} color="#9A8893" />
        <Text style={styles.textoDato}>{totalEventos} {totalEventos === 1 ? 'parada' : 'paradas'}</Text>
      </View>
      <View style={styles.dato}>
        <Icono nombre={tipo === 'UN_DIA' ? 'route' : 'cal'} tamano={13} color="#9A8893" />
        <Text style={styles.textoDato}>
          {tipo === 'UN_DIA' ? (paradas[0] ? fechaCorta(paradas[0].fechaInicio) : 'Un día') : `${dias} días`}
        </Text>
      </View>
      {minutosTotales ? (
        <View style={styles.dato}>
          <Icono nombre="bus" tamano={13} color="#9A8893" />
          <Text style={styles.textoDato}>{minutosTotales} min de traslados</Text>
        </View>
      ) : null}
    </View>
  );

  if (compacta) {
    return (
      <TarjetaViva style={style} indice={indice}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Ver ruta ${nombre}`} style={[styles.fila, vidrio, styles.llenar]}>
        <PortadaEvento imagenUrl={fotos[0]?.imagenUrl ?? null} categoria={fotos[0]?.categoria?.nombre ?? ''} style={styles.fotoFila} tamanoIcono={28} />
        <View style={styles.flex}>
          <EtiquetaDuracion tipo={tipo} />
          <Text style={styles.nombreFila} numberOfLines={2}>{nombre}</Text>
          {creadaPor ? <View style={styles.autorFila}><Autor creadaPor={creadaPor} deOrganizador={deOrganizador} /></View> : null}
          {datos}
        </View>
        {esGuardada !== undefined ? <Marcador guardada={esGuardada} /> : null}
      </Pressable>
      </TarjetaViva>
    );
  }

  return (
    <TarjetaViva style={style} indice={indice}>
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Ver ruta ${nombre}`} style={({ pressed }) => [styles.tarjeta, vidrio, styles.llenar, pressed && styles.presionada]}>
      <View style={[styles.collage, { height: altoFotos }]}>
        <PortadaEvento imagenUrl={fotos[0]?.imagenUrl ?? null} categoria={fotos[0]?.categoria?.nombre ?? ''} style={styles.fotoGrande} tamanoIcono={36} />
        {fotos.length > 1 ? (
          <View style={styles.columnaFotos}>
            {fotos.slice(1, 3).map((f) => (
              <PortadaEvento key={f.id} imagenUrl={f.imagenUrl ?? null} categoria={f.categoria?.nombre ?? ''} style={styles.fotoChica} tamanoIcono={22} />
            ))}
          </View>
        ) : null}
        {creadaPor ? <View style={styles.autorFoto}><Autor creadaPor={creadaPor} deOrganizador={deOrganizador} sobreFoto /></View> : null}
      </View>
      <View style={styles.cuerpo}>
        <View style={styles.filaEtiquetas}>
          <EtiquetaDuracion tipo={tipo} />
          {categorias.map((c) => (
            <Insignia key={c} texto={c} chica />
          ))}
          <View style={styles.flex} />
          {esGuardada !== undefined ? <Marcador guardada={esGuardada} /> : null}
        </View>
        <Text style={styles.nombre}>{nombre}</Text>
        {motivo ? (
          <View style={styles.dato}>
            <Icono nombre="spark" tamano={13} color="#7350B8" />
            <Text style={styles.motivo}>{motivo}</Text>
          </View>
        ) : null}
        {subtitulo ? <Text style={styles.subtitulo} numberOfLines={2}>{subtitulo}</Text> : null}
        {datos}
      </View>
    </Pressable>
    </TarjetaViva>
  );
}

const styles = StyleSheet.create({
  llenar: { flexGrow: 1 },
  flex: { flex: 1, minWidth: 0 },
  tarjeta: { borderRadius: 24, overflow: 'hidden' },
  presionada: { opacity: 0.9 },
  collage: { flexDirection: 'row', gap: 3 },
  fotoGrande: { flex: 2 },
  columnaFotos: { flex: 1, gap: 3 },
  fotoChica: { flex: 1 },
  cuerpo: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14, gap: 6 },
  filaEtiquetas: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  nombre: { fontFamily: fonts.extrabold, fontSize: 16, color: '#3A2E39', marginTop: 2 },
  subtitulo: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 17, color: '#7A6874' },
  motivo: { fontFamily: fonts.bold, fontSize: 11.5, color: '#7350B8' },
  datos: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  dato: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  textoDato: { fontFamily: fonts.bold, fontSize: 11, color: '#7A6874' },
  marcador: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  marcadorActivo: { backgroundColor: '#E8869F', borderWidth: 1.5, borderColor: '#FFFFFF', boxShadow: '0px 4px 10px rgba(232,134,159,0.35)' },
  fila: { borderRadius: 22, padding: 9, flexDirection: 'row', alignItems: 'center', gap: 11 },
  fotoFila: { width: 80, height: 80, borderRadius: 16, borderWidth: 2, borderColor: '#FFFFFF' },
  autor: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', maxWidth: '100%', gap: 5, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, borderWidth: 1.5, borderColor: '#FFFFFF' },
  autorRunaGo: { backgroundColor: '#F3ECFF' },
  autorOrganizador: { backgroundColor: '#E3F1FB' },
  textoAutor: { flexShrink: 1, fontFamily: fonts.extrabold, fontSize: 11, lineHeight: 15 },
  autorFoto: { position: 'absolute', left: 10, top: 10, maxWidth: '75%' },
  sombraAutor: { boxShadow: '0px 4px 10px rgba(60,40,90,0.18)' },
  autorFila: { marginBottom: 5 },
  nombreFila: { fontFamily: fonts.extrabold, fontSize: 13.5, lineHeight: 17, color: '#3A2E39', marginTop: 6, marginBottom: 5 },
});
