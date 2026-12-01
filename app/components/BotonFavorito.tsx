import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useFavoritos } from '@/context/FavoritosContext';
import { fonts, vertical, vidrio } from '@/theme';
import { Brillo } from './Brillo';
import { Icono } from './Icono';

type Props = {
  eventoId: number;
  conTexto?: boolean;
  tamano?: number;
  onError?: (mensaje: string) => void;
};

// Corazón de las vistas: vidrio con corazón rojo, y rosa con corazón blanco cuando ya está guardado
export function BotonFavorito({ eventoId, conTexto = false, tamano = 34, onError }: Props) {
  const { esFavorito, alternarFavorito } = useFavoritos();
  const [ocupado, setOcupado] = useState(false);
  const guardado = esFavorito(eventoId);

  async function alternar() {
    setOcupado(true);
    try {
      await alternarFavorito(eventoId);
    } catch (e) {
      onError?.(e instanceof Error ? e.message : 'No pudimos guardar el evento');
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Pressable
      onPress={alternar}
      disabled={ocupado}
      accessibilityRole="button"
      accessibilityLabel={guardado ? 'Quitar de favoritos' : 'Guardar en favoritos'}
      accessibilityState={{ selected: guardado, disabled: ocupado }}
      hitSlop={6}
      style={({ pressed }) => [
        conTexto ? styles.conTexto : [styles.circulo, { width: tamano, height: tamano, borderRadius: tamano / 2 }],
        guardado ? [vertical('#FDE3EC', '#E8869F'), styles.guardado] : vidrio,
        pressed && styles.presionado,
      ]}
    >
      <Brillo redondo={!conTexto} />
      <Icono
        nombre="heart"
        tamano={conTexto ? 17 : tamano * 0.47}
        color={guardado ? (conTexto ? '#D9483F' : '#FFFFFF') : '#D9483F'}
        relleno={guardado ? (conTexto ? '#D9483F' : '#FFFFFF') : 'none'}
      />
      {conTexto ? <Text style={[styles.texto, guardado && styles.textoGuardado]}>{guardado ? 'Guardado' : 'Guardar'}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circulo: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  conTexto: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    minHeight: 46,
    paddingHorizontal: 18,
    borderRadius: 999,
    overflow: 'hidden',
  },
  guardado: {
    backgroundColor: '#F2B3C4',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    boxShadow: '0px 6px 14px rgba(232, 134, 159, 0.35)',
  },
  presionado: { opacity: 0.8 },
  texto: { fontFamily: fonts.extrabold, fontSize: 13.5, color: '#3A2E39' },
  textoGuardado: { color: '#7A2340' },
});
