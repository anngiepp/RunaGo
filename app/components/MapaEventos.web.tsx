import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import maplibregl, { type StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEsMovil } from '@/hooks/useEsMovil';
import { abrirComoLlegar } from '@/lib/comoLlegar';
import { estiloDeCategoria } from '@/lib/categorias';
import { fechaCorta, horaCorta, precioReferencial } from '@/lib/formato';
import { obtenerUbicacion } from '@/lib/ubicacion';
import { fonts, trazos, vidrio } from '@/theme';
import type { Evento } from '@/types';
import { BotonFavorito } from './BotonFavorito';
import { Button } from './Button';
import { Icono } from './Icono';
import { Insignia } from './Insignia';
import { Atribucion } from './MapaDecorativo';
import { PortadaEvento } from './PortadaEvento';

type Props = {
  eventos: Evento[];
  onVerDetalle: (id: number) => void;
  style?: StyleProp<ViewStyle>;
  elegidoId?: number;
  onElegir?: (id: number | undefined) => void;
  margenTarjeta?: number; // espacio libre abajo para la tarjeta (barra del celular)
  sinControles?: boolean;
  sinTarjeta?: boolean; // vista previa: solo los pines, el detalle va fuera del mapa
};

const LIMA: [number, number] = [-77.0428, -12.0464];
const TESELAS = process.env.EXPO_PUBLIC_MAPA_TESELAS;

const estilo: StyleSpecification = {
  version: 8,
  sources: TESELAS
    ? { osm: { type: 'raster', tiles: [TESELAS], tileSize: 256, attribution: '© OpenStreetMap contributors' } }
    : {},
  layers: [
    { id: 'fondo', type: 'background', paint: { 'background-color': '#FBF6EC' } },
    ...(TESELAS
      ? [{ id: 'osm', type: 'raster' as const, source: 'osm', paint: { 'raster-saturation': -0.35, 'raster-brightness-min': 0.12, 'raster-contrast': -0.1 } }]
      : []),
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
    return [evento.longitud + radio * Math.cos(angulo), evento.latitud + radio * Math.sin(angulo)] as [number, number];
  });
}

// Gota brillante con el degradado e ícono de la categoría (la elegida es más grande y con halo)
function crearGota(categoria: string, grande: boolean) {
  const cat = estiloDeCategoria(categoria);
  const t = grande ? 52 : 38;
  const gota = document.createElement('div');
  gota.style.cssText = `width:${t}px;height:${t}px;border-radius:50% 50% 50% 4px;transform:rotate(-45deg);border:2.5px solid #fff;cursor:pointer;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden;background:linear-gradient(180deg,${cat.mosaico[0]},${cat.mosaico[1]});box-shadow:${grande ? '0 0 0 7px rgba(255,255,255,.6),0 10px 18px rgba(60,40,40,.3)' : '0 6px 12px rgba(60,40,40,.25)'}`;
  const icono = grande ? 22 : 17;
  gota.innerHTML = `<span style="position:absolute;left:12%;top:8%;width:60%;height:40%;border-radius:50%;background:rgba(255,255,255,.55)"></span><svg viewBox="0 0 24 24" width="${icono}" height="${icono}" style="transform:rotate(45deg);position:relative" fill="none" stroke="#3A2E39" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${trazos[cat.icono]}</svg>`;
  const ancla = document.createElement('div');
  ancla.style.cssText = `width:${t}px;height:${t * 1.2}px;display:flex;align-items:flex-start;justify-content:center`;
  ancla.appendChild(gota);
  return ancla;
}

function crearYo() {
  const punto = document.createElement('div');
  punto.style.cssText = 'width:20px;height:20px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff9a92,#d9483f);border:3px solid #fff;box-shadow:0 0 0 12px rgba(217,72,63,.16),0 3px 6px rgba(0,0,0,.2)';
  return punto;
}

export function MapaEventos({ eventos, onVerDetalle, style, elegidoId, onElegir, margenTarjeta = 0, sinControles = false, sinTarjeta = false }: Props) {
  const esMovil = useEsMovil();
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<maplibregl.Map | null>(null);
  const marcadores = useRef<maplibregl.Marker[]>([]);
  const [elegidoInterno, setElegidoInterno] = useState<number>();
  const [ubicacion, setUbicacion] = useState<[number, number]>();
  const [error, setError] = useState('');
  const elegido = elegidoId ?? elegidoInterno;

  function elegir(id: number | undefined) {
    setElegidoInterno(id);
    onElegir?.(id);
  }

  useEffect(() => {
    if (!contenedor.current) return;
    const nuevo = new maplibregl.Map({ container: contenedor.current, style: estilo, center: LIMA, zoom: 11, attributionControl: false });
    mapa.current = nuevo;

    // Si el usuario no da permiso, el mapa se queda en Lima
    obtenerUbicacion()
      .then(({ latitud, longitud }) => {
        const tu = crearYo();
        tu.setAttribute('aria-label', 'Tu ubicación');
        new maplibregl.Marker({ element: tu }).setLngLat([longitud, latitud]).addTo(nuevo);
        setUbicacion([longitud, latitud]);
      })
      .catch(() => undefined);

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
      const gota = crearGota(evento.categoria.nombre, evento.id === elegido);
      gota.addEventListener('click', (e) => {
        e.stopPropagation();
        elegir(evento.id);
      });
      gota.setAttribute('aria-label', evento.titulo);
      return new maplibregl.Marker({ element: gota, anchor: 'bottom' }).setLngLat(posiciones[i]).addTo(actual);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    actual.fitBounds(limites, { padding: 70, maxZoom: 15, duration: 0 });
  }, [eventos, ubicacion]);

  async function comoLlegar(evento: Evento) {
    try {
      await abrirComoLlegar({ latitud: evento.latitud, longitud: evento.longitud });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos abrir Google Maps');
    }
  }

  function centrar() {
    if (ubicacion) mapa.current?.flyTo({ center: ubicacion, zoom: 14 });
  }

  // Si el evento elegido ya no está en los resultados, la tarjeta no se muestra
  const visible = eventos.find((evento) => evento.id === elegido);

  return (
    <View style={[styles.mapa, style]}>
      <div ref={contenedor} style={{ position: 'absolute', inset: 0 }} />
      {sinControles ? null : (
        <View style={[styles.controles, esMovil && styles.controlesMovil]}>
          {esMovil ? null : (
            <>
              <BotonMapa icono="zoomin" etiqueta="Acercar" onPress={() => mapa.current?.zoomIn()} />
              <BotonMapa icono="zoomout" etiqueta="Alejar" onPress={() => mapa.current?.zoomOut()} />
            </>
          )}
          <BotonMapa icono="locate" etiqueta="Centrar en mí" onPress={centrar} />
        </View>
      )}
      {visible && !sinTarjeta ? (
        <View style={[styles.tarjeta, vidrio, esMovil ? [styles.tarjetaMovil, { bottom: margenTarjeta + 12 }] : styles.tarjetaWeb]}>
          {esMovil ? (
            <PortadaEvento imagenUrl={visible.imagenUrl} categoria={visible.categoria.nombre} style={styles.fotoMovil} tamanoIcono={26} />
          ) : (
            <PortadaEvento imagenUrl={visible.imagenUrl} categoria={visible.categoria.nombre} style={styles.fotoWeb} tamanoIcono={32} />
          )}
          <View style={[styles.datos, !esMovil && styles.datosWeb]}>
            <Insignia texto={visible.categoria.nombre} chica />
            <Text style={styles.titulo} numberOfLines={2}>{visible.titulo}</Text>
            <View style={styles.linea}>
              <Icono nombre="cal" tamano={12} color="#9A8893" />
              <Text style={styles.meta}>
                {fechaCorta(visible.fechaInicio).replace(/ \w+$/, '')} · {horaCorta(visible.fechaInicio)} ·{' '}
              </Text>
              <Text style={styles.precio}>{precioReferencial(visible.precioReferencia)}</Text>
            </View>
            <View style={styles.linea}>
              <Icono nombre="pin" tamano={12} color="#9A8893" />
              <Text style={styles.meta}>{visible.lugar.distrito}</Text>
            </View>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <View style={styles.botones}>
              <Button titulo="Ver detalle" tamano="sm" onPress={() => onVerDetalle(visible.id)} style={!esMovil && styles.flex} />
              <Button titulo="Cómo llegar" tamano="sm" variante="secundario" iconoIzquierda="route" onPress={() => comoLlegar(visible)} style={!esMovil && styles.flex} />
            </View>
          </View>
          {esMovil ? (
            <View style={styles.corazon}>
              <BotonFavorito eventoId={visible.id} tamano={32} />
            </View>
          ) : (
            <Pressable onPress={() => elegir(undefined)} accessibilityRole="button" accessibilityLabel="Cerrar" style={[styles.cerrar, vidrio]}>
              <Icono nombre="x" tamano={14} color="#7A6874" grosor={2.6} />
            </Pressable>
          )}
        </View>
      ) : null}
      <Atribucion style={[styles.atribucion, esMovil && visible && { bottom: margenTarjeta + 150 }]} />
    </View>
  );
}

function BotonMapa({ icono, etiqueta, onPress }: { icono: 'zoomin' | 'zoomout' | 'locate'; etiqueta: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={etiqueta} style={[styles.botonMapa, vidrio]}>
      <Icono nombre={icono} tamano={19} color="#3A2E39" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  mapa: { position: 'relative', overflow: 'hidden', backgroundColor: '#FBF6EC' },
  controles: { position: 'absolute', right: 18, bottom: 60, gap: 9 },
  controlesMovil: { right: 14, bottom: undefined, top: '48%' },
  botonMapa: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  tarjeta: { position: 'absolute', borderRadius: 22, overflow: 'hidden' },
  tarjetaMovil: { left: 14, right: 14, flexDirection: 'row', gap: 10, padding: 10 },
  tarjetaWeb: { left: '32%', top: 120, width: 300 },
  fotoMovil: { width: 86, height: 96, borderRadius: 17, borderWidth: 2, borderColor: '#FFFFFF' },
  fotoWeb: { height: 120 },
  datos: { flex: 1, gap: 3 },
  datosWeb: { flex: undefined, padding: 14, paddingTop: 11 },
  titulo: { fontFamily: fonts.extrabold, fontSize: 14.5, lineHeight: 18, color: '#3A2E39', marginTop: 4 },
  linea: { flexDirection: 'row', alignItems: 'center', gap: 4, flexWrap: 'wrap' },
  meta: { fontFamily: fonts.semibold, fontSize: 11, color: '#7A6874' },
  precio: { fontFamily: fonts.extrabold, fontSize: 11, color: '#4E8A2A' },
  error: { fontFamily: fonts.bold, fontSize: 11, color: '#C23A33' },
  botones: { flexDirection: 'row', gap: 6, marginTop: 7 },
  corazon: { position: 'absolute', top: 10, right: 10 },
  cerrar: { position: 'absolute', top: 10, right: 10, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  atribucion: { position: 'absolute', right: 14, bottom: 14 },
});
