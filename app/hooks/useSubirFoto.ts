import { useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { subirFoto } from '@/services/organizador';

// Abre la galería, sube la foto elegida y entrega su URL
export function useSubirFoto(onSubida: (url: string) => void) {
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState('');

  async function elegir() {
    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
    });
    if (resultado.canceled) return;

    const foto = resultado.assets[0];
    setError('');
    setSubiendo(true);
    try {
      onSubida(await subirFoto(foto.uri, foto.mimeType ?? 'image/jpeg'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo subir la foto');
    } finally {
      setSubiendo(false);
    }
  }

  return { elegir, subiendo, error };
}
