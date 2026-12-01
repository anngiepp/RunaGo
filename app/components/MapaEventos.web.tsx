import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import maplibregl, { type StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEsMovil } from '@/hooks/useEsMovil';
import { colorDeCategoria } from '@/lib/categorias';
import { fechaCorta } from '@/lib/formato';
import { obtenerUbicacion } from '@/lib/ubicacion';
import { colors, fonts, radius, shadows, spacing, text } from '@/theme';
import type { Evento } from '@/types';
import { Button } from './Button';

type Props = {
  eventos: Evento[];
  onVerDetalle: (id: number) => void;
};

const LIMA: [number, number] = [-77.0428, -12.0464];
const TESELAS = process.env.EXPO_PUBLIC_MAPA_TESELAS;

const estilo: StyleSpecification = {
  version: 8,
  sources: TESELAS
    ? {
        osm: {
          type: 'raster',
          tiles: [TESELAS],
          tileSize: 256,
          attribution: '© OpenStreetMap contributors',
        },
      }
    : {},
  layers: [
    { id: 'fondo', type: 'background', paint: { 'background-color': colors.crema } },
    ...(TESELAS ? [{ id: 'osm', type: 'raster' as const, source: 'osm' }] : []),
  ],
};

// Varios eventos en el mismo lugar se separan unos metros en círculo para poder tocarlos
function separarRepetidos(eventos: Evento[]) {
  const vistos = new Map<string, number>();
  return eventos.map((evento) => {
    const clave = `${evento.latitud},${evento.longitud}`;
    const veces = vistos.get(clave) ?? 0;
    vistos.set(clave, veces + 1);
    if (veces === 0) return [evento.longitud, evento.latitud] as [number, number];
    const angulo = (veces * Math.PI) / 3;
    const radio = 0.0004 * Math.ceil(veces / 6);
    return [
      evento.longitud + radio * Math.cos(angulo),
      evento.latitud + radio * Math.sin(angulo),
    ] as [number, number];
  });
}

// Un círculo simple; el elegido se pinta de menta
function crearPunto(color: string, borde: string) {
  const punto = document.createElement('div');
  punto.style.width = '20px';
  punto.style.height = '20px';
  punto.style.borderRadius = '50%';
  punto.style.border = `3px solid ${borde}`;
  punto.style.background = color;
  punto.style.boxShadow = '0px 4px 10px rgba(58, 46, 57, 0.25)';
  punto.style.cursor = 'pointer';
  return punto;
}

export function MapaEventos({ eventos, onVerDetalle }: Props) {
  const esMovil = useEsMovil();
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<maplibregl.Map | null>(null);
  const marcadores = useRef<maplibregl.Marker[]>([]);
  const [elegido, setElegido] = useState<Evento>();
  const [sinUbicacion, setSinUbicacion] = useState(false);
  const [ubicacion, setUbicacion] = useState<[number, number]>();

  useEffect(() => {
    if (!contenedor.current) return;
    const nuevo = new maplibregl.Map({
      container: contenedor.current,
      style: estilo,
      center: LIMA,
      zoom: 11,
      attributionControl: { compact: false },
    });
    nuevo.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    mapa.current = nuevo;

    // Si el usuario no da permiso, el mapa se queda en Lima
    obtenerUbicacion()
      .then(({ latitud, longitud }) => {
        const tu = crearPunto(colors.rojo, colors.blanco);
        new maplibregl.Marker({ element: tu }).setLngLat([longitud, latitud]).addTo(nuevo);
        tu.setAttribute('aria-label', 'Tu ubicación');
        setUbicacion([longitud, latitud]);
      })
      .catch(() => setSinUbicacion(true));

    return () => {
      nuevo.remove();
      mapa.current = null;
    };
  }, []);

  useEffect(() => {
    const actual = mapa.current;
    if (!actual) return;

    marcadores.current.forEach((marcador) => marcador.remove());
    const posiciones = separarRepetidos(eventos);
    marcadores.current = eventos.map((evento, i) => {
      const esElegido = evento.id === elegido?.id;
      const punto = crearPunto(
        esElegido ? colors.naranja : colorDeCategoria(evento.categoria.nombre).texto,
        colors.blanco,
      );
      punto.dataset.evento = String(evento.id);
      punto.addEventListener('click', (e) => {
        e.stopPropagation();
        setElegido(evento);
      });
      const marcador = new maplibregl.Marker({ element: punto })
        .setLngLat(posiciones[i])
        .addTo(actual);
      // MapLibre le pone "Map marker"; mejor que se lea el nombre del evento
      punto.setAttribute('aria-label', evento.titulo);
      return marcador;
    });
  }, [eventos, elegido]);

  // Encuadra los resultados (y tu ubicación, si la diste) cada vez que cambian los filtros
  useEffect(() => {
    const actual = mapa.current;
    if (!actual) return;
    const puntos: [number, number][] = eventos.map((evento) => [evento.longitud, evento.latitud]);
    if (ubicacion) puntos.push(ubicacion);
    if (puntos.length === 0) return;
    if (puntos.length === 1) {
      actual.jumpTo({ center: puntos[0], zoom: 14 });
      return;
    }
    const limites = new maplibregl.LngLatBounds(puntos[0], puntos[0]);
    puntos.forEach((punto) => limites.extend(punto));
    actual.fitBounds(limites, { padding: 60, maxZoom: 15, duration: 0 });
  }, [eventos, ubicacion]);

  // Si el evento elegido ya no está en los resultados, la tarjeta no se muestra
  const visible = eventos.find((evento) => evento.id === elegido?.id);

  return (
    <View style={styles.contenedor}>
      {!TESELAS ? (
        <Text style={text.cuerpoSm}>
          Falta la variable EXPO_PUBLIC_MAPA_TESELAS: el mapa se ve sin calles.
        </Text>
      ) : null}
      {sinUbicacion ? (
        <Text style={text.cuerpoSm}>
          No tenemos tu ubicación: el mapa se centra en Lima y en los eventos.
        </Text>
      ) : null}
      <View style={[styles.mapa, { height: esMovil ? 420 : 520 }]}>
        <div ref={contenedor} style={{ position: 'absolute', inset: 0 }} />
        {visible ? (
          <View style={styles.tarjeta}>
            <View style={styles.cabecera}>
              <Text style={styles.titulo} numberOfLines={2}>
                {visible.titulo}
              </Text>
              <Pressable
                onPress={() => setElegido(undefined)}
                accessibilityRole="button"
                accessibilityLabel="Cerrar"
                hitSlop={8}
              >
                <Ionicons name="close" size={20} color={colors.texto} />
              </Pressable>
            </View>
            <Text style={text.cuerpoSm}>
              {fechaCorta(visible.fechaInicio)} · {visible.lugar.distrito}
            </Text>
            <Button
              titulo="Ver detalle"
              variante="contorno"
              onPress={() => onVerDetalle(visible.id)}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    gap: spacing.sm,
  },
  mapa: {
    position: 'relative',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borde,
    overflow: 'hidden',
  },
  tarjeta: {
    position: 'absolute',
    left: spacing.sm,
    right: spacing.sm,
    bottom: spacing.lg,
    maxWidth: 360,
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    backgroundColor: colors.blanco,
    ...shadows.duraSm,
  },
  cabecera: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  titulo: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 16,
    lineHeight: 21,
    color: colors.texto,
  },
});
