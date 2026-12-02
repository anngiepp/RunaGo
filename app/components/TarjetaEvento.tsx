import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { hoyEnLima } from '@/lib/fechasBusqueda';
import { fechaCorta, horaCorta, precioReferencial } from '@/lib/formato';
import { fonts, vidrio } from '@/theme';
import type { Evento } from '@/types';
import { TarjetaViva } from './Animaciones';
import { BotonFavorito } from './BotonFavorito';
import { Icono } from './Icono';
import { Insignia } from './Insignia';
import { PortadaEvento } from './PortadaEvento';

type Props = {
  evento: Evento;
  onPress: () => void;
  onErrorFavorito?: (mensaje: string) => void;
  style?: StyleProp<ViewStyle>;
  motivo?: string;
  compacta?: boolean; // fila con miniatura (lista de Buscar en el celular)
  mini?: boolean; // tarjetita de "Esta semana"
  distancia?: string;
  altoFoto?: number;
  pasado?: boolean;
  chica?: boolean;
  indice?: number; // posición en la lista: las tarjetas entran una tras otra
};

// Tarjeta de evento de las vistas: de vidrio, foto redondeada, etiqueta de categoría y corazón
export function TarjetaEvento({ evento, onPress, onErrorFavorito, style, motivo, compacta = false, mini = false, distancia, altoFoto = 150, pasado = false, chica = false, indice = 0 }: Props) {
  const esHoy = hoyEnLima(new Date(evento.fechaInicio)) === hoyEnLima();
  const lugar = distancia ? `${evento.lugar.distrito} · ${distancia}` : evento.lugar.distrito;

  if (mini) {
    return (
      <TarjetaViva style={style} indice={indice}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Ver ${evento.titulo}`} style={[styles.mini, vidrio, styles.llenar]}>
        <PortadaEvento imagenUrl={evento.imagenUrl} categoria={evento.categoria.nombre} style={styles.fotoMini} tamanoIcono={24} />
        <View style={styles.datosMini}>
          <Insignia texto={evento.categoria.nombre} chica />
          <Text style={styles.tituloMini} numberOfLines={2}>{evento.titulo}</Text>
          <Text style={styles.meta} numberOfLines={1}>{fechaCorta(evento.fechaInicio).replace(/ \w+$/, '')} · {evento.lugar.distrito}</Text>
        </View>
      </Pressable>
      </TarjetaViva>
    );
  }

  if (compacta) {
    return (
      // El corazón va al lado del Pressable y no dentro: en web no puede haber un botón dentro de otro
      <TarjetaViva style={style} indice={indice}>
      <View style={[styles.fila, vidrio, styles.llenar]}>
        <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Ver ${evento.titulo}`} style={styles.filaToque}>
          <PortadaEvento imagenUrl={evento.imagenUrl} categoria={evento.categoria.nombre} style={styles.miniatura} tamanoIcono={26} />
          <View style={styles.flex}>
            <View style={styles.insignias}>
              <Insignia texto={evento.categoria.nombre} chica />
              {esHoy ? <Insignia texto="HOY" chica /> : null}
            </View>
            <Text style={styles.tituloFila} numberOfLines={2}>{evento.titulo}</Text>
            <View style={styles.linea}>
              <Icono nombre="cal" tamano={12} color="#9A8893" />
              <Text style={styles.meta}>{fechaCorta(evento.fechaInicio).replace(/ \w+$/, '')} · {horaCorta(evento.fechaInicio)}</Text>
            </View>
            <View style={styles.linea}>
              <Icono nombre="pin" tamano={12} color="#9A8893" />
              <Text style={styles.meta}>{lugar} · </Text>
              <Text style={styles.precio}>{precioReferencial(evento.precioReferencia)}</Text>
            </View>
          </View>
        </Pressable>
        <View style={styles.corazonFila}>
          <BotonFavorito eventoId={evento.id} onError={onErrorFavorito} />
        </View>
      </View>
      </TarjetaViva>
    );
  }

  return (
    <TarjetaViva style={style} indice={indice}>
    <View style={[styles.tarjeta, vidrio, pasado && styles.pasado, styles.llenar]}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Ver ${evento.titulo}`} style={({ pressed }) => pressed && styles.presionada}>
        <PortadaEvento imagenUrl={evento.imagenUrl} categoria={evento.categoria.nombre} style={{ height: altoFoto }} />
        {pasado ? (
          <View style={styles.yaPaso}>
            <Text style={styles.textoYaPaso}>Ya pasó</Text>
          </View>
        ) : null}
        <View style={[styles.contenido, chica && styles.contenidoChico]}>
          <View style={styles.insignias}>
            <Insignia texto={evento.categoria.nombre} chica={chica} />
            {esHoy && !pasado ? <Insignia texto="HOY" chica={chica} /> : null}
          </View>
          <Text style={[styles.titulo, chica && styles.tituloChico]} numberOfLines={2}>{evento.titulo}</Text>
          <View style={styles.linea}>
            <Icono nombre="cal" tamano={13} color="#9A8893" />
            <Text style={styles.metaGrande}>{fechaCorta(evento.fechaInicio).replace(/ \w+$/, '')} · {horaCorta(evento.fechaInicio)}</Text>
          </View>
          <View style={styles.linea}>
            <Icono nombre="pin" tamano={13} color="#9A8893" />
            <Text style={styles.metaGrande}>{lugar} · </Text>
            <Text style={[styles.precio, styles.precioGrande]}>{precioReferencial(evento.precioReferencia)}</Text>
          </View>
          {motivo ? (
            <View style={styles.linea}>
              <Icono nombre="spark" tamano={13} color="#E58A2B" />
              <Text style={styles.motivo}>{motivo}</Text>
            </View>
          ) : null}
        </View>
      </Pressable>
      <View style={[styles.corazon, chica && styles.corazonChico]}>
        <BotonFavorito eventoId={evento.id} tamano={chica ? 32 : 34} onError={onErrorFavorito} />
      </View>
    </View>
    </TarjetaViva>
  );
}

const styles = StyleSheet.create({
  llenar: { flexGrow: 1 },
  flex: { flex: 1, minWidth: 0 },
  tarjeta: { borderRadius: 24, overflow: 'hidden' },
  presionada: { opacity: 0.88 },
  pasado: { opacity: 0.62 },
  yaPaso: { position: 'absolute', left: 9, top: 9, paddingVertical: 3, paddingHorizontal: 8, borderRadius: 999, backgroundColor: 'rgba(58,46,57,0.7)' },
  textoYaPaso: { fontFamily: fonts.extrabold, fontSize: 9.5, color: '#FFFFFF' },
  contenidoChico: { paddingHorizontal: 11, paddingTop: 9, paddingBottom: 11 },
  tituloChico: { fontSize: 13, lineHeight: 16 },
  corazonChico: { top: 9, right: 9 },
  corazon: { position: 'absolute', top: 12, right: 12 },
  contenido: { paddingHorizontal: 15, paddingTop: 12, paddingBottom: 14, gap: 3 },
  insignias: { flexDirection: 'row', gap: 5, marginBottom: 3 },
  titulo: { fontFamily: fonts.extrabold, fontSize: 15, lineHeight: 19, color: '#3A2E39', marginBottom: 2 },
  linea: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4, marginTop: 2 },
  meta: { fontFamily: fonts.semibold, fontSize: 10.5, color: '#7A6874' },
  metaGrande: { fontFamily: fonts.semibold, fontSize: 12, color: '#7A6874' },
  precio: { fontFamily: fonts.extrabold, fontSize: 10.5, color: '#4E8A2A' },
  precioGrande: { fontSize: 12 },
  motivo: { fontFamily: fonts.bold, fontSize: 12, color: '#C26A1B' },
  fila: { borderRadius: 22, padding: 9, flexDirection: 'row', alignItems: 'center' },
  filaToque: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11, paddingRight: 40 },
  miniatura: { width: 76, height: 76, borderRadius: 16, borderWidth: 2, borderColor: '#FFFFFF' },
  tituloFila: { fontFamily: fonts.extrabold, fontSize: 13.5, lineHeight: 17, color: '#3A2E39', marginTop: 4, marginBottom: 1 },
  corazonFila: { position: 'absolute', top: 9, right: 9 },
  mini: { width: 150, borderRadius: 20, overflow: 'hidden' },
  fotoMini: { height: 92 },
  datosMini: { paddingHorizontal: 10, paddingTop: 8, paddingBottom: 10, gap: 4 },
  tituloMini: { fontFamily: fonts.extrabold, fontSize: 12, lineHeight: 15, color: '#3A2E39' },
});
