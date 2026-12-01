import { SvgXml } from 'react-native-svg';
import { trazos, type NombreIcono } from '@/theme';

type Props = {
  nombre: NombreIcono;
  tamano?: number;
  color?: string;
  grosor?: number;
  relleno?: string;
};

// Ícono de línea de los diseños (mismos trazos que las vistas aprobadas)
export function Icono({ nombre, tamano = 18, color = '#3A2E39', grosor = 2.2, relleno = 'none' }: Props) {
  const xml = `<svg viewBox="0 0 24 24" fill="${relleno}" stroke="${color}" stroke-width="${grosor}" stroke-linecap="round" stroke-linejoin="round">${trazos[nombre]}</svg>`;
  return <SvgXml xml={xml} width={tamano} height={tamano} />;
}
