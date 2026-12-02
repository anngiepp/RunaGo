import {
  Animated,
  ImageBackground,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { estiloDeCategoria } from '@/lib/categorias';
import { fondoCss, fonts, vertical, vidrio } from '@/theme';
import { Elevable, Flotante, Pulso } from './Animaciones';
import { BurbujaSuelta } from './Fondo';
import fotoCafe from '@/assets/fotos/cafe.jpg';
import fotoFeria from '@/assets/fotos/feria.jpg';
import fotoArte from '@/assets/fotos/arte.jpg';
import fotoJazz from '@/assets/fotos/jazz.jpg';
import fotoCaminata from '@/assets/fotos/caminata.jpg';
import fotoMercado from '@/assets/fotos/mercado.jpg';
import fotoPostal from '@/assets/fotos/postal.jpg';

export const fotos = {
  cafe: fotoCafe,
  feria: fotoFeria,
  arte: fotoArte,
  jazz: fotoJazz,
  caminata: fotoCaminata,
  mercado: fotoMercado,
  postal: fotoPostal,
};

type Foto = {
  foto: ImageSourcePropType;
  x: number;
  y: number;
  tamano: number;
  etiqueta: string;
  categoria: string;
  nota: string;
};
type Pin = { x: number; y: number; tamano: number; colores: [string, string] };
type Burbuja = { x: number; y: number; tamano: number };

type Escena = {
  mapa: { x: number; y: number; tamano: number; borde: number };
  mar: { x: number; ancho: number };
  calles: {
    x?: number;
    y?: number;
    ancho?: number;
    grosor: number;
    giro?: number;
  }[];
  pines: Pin[];
  yo: { x: number; y: number };
  etiquetas?: { texto: string; x: number; y: number; giro?: number }[];
  fotos: Foto[];
  burbujas: Burbuja[];
  atribucion: { x: number; y: number; ancho: number; tamano: number };
};

const naranja: [string, string] = ['#FFC46B', '#EE8F3A'];
const azul: [string, string] = ['#E6F3FC', '#8FC6EA'];
const rosa: [string, string] = ['#FDE6EE', '#EE9FBD'];
const menta: [string, string] = ['#E3F7F1', '#7FCFB8'];

// Mismas posiciones que las vistas aprobadas (lienzo de 390 en el celular y de 700 en web)
const escenas: Record<'movil' | 'web', Escena> = {
  movil: {
    mapa: { x: 80, y: 60, tamano: 230, borde: 4 },
    mar: { x: -30, ancho: 80 },
    calles: [
      { x: 50, y: 90, grosor: 8 },
      { x: 60, y: 160, grosor: 8 },
      { x: 130, grosor: 8 },
    ],
    pines: [
      { x: 96, y: 96, tamano: 38, colores: naranja },
      { x: 160, y: 60, tamano: 26, colores: azul },
      { x: 70, y: 150, tamano: 26, colores: rosa },
    ],
    yo: { x: 150, y: 140 },
    fotos: [
      {
        foto: fotos.mercado,
        x: 14,
        y: 20,
        tamano: 86,
        etiqueta: 'Ferias · HOY',
        categoria: 'Ferias',
        nota: '650 m',
      },
      {
        foto: fotos.jazz,
        x: 296,
        y: 8,
        tamano: 78,
        etiqueta: 'Jazz',
        categoria: 'Jazz',
        nota: '350 m',
      },
      {
        foto: fotos.caminata,
        x: 8,
        y: 236,
        tamano: 72,
        etiqueta: 'Deporte',
        categoria: 'Deporte',
        nota: '1,2 km',
      },
      {
        foto: fotos.arte,
        x: 300,
        y: 226,
        tamano: 80,
        etiqueta: 'Arte urbano',
        categoria: 'Arte urbano',
        nota: '900 m',
      },
    ],
    burbujas: [
      { x: 250, y: 30, tamano: 34 },
      { x: 60, y: 150, tamano: 18 },
      { x: 240, y: 330, tamano: 26 },
      { x: 330, y: 180, tamano: 14 },
    ],
    atribucion: { x: 96, y: 300, ancho: 200, tamano: 8 },
  },
  web: {
    mapa: { x: 145, y: 90, tamano: 400, borde: 5 },
    mar: { x: -40, ancho: 130 },
    calles: [
      { x: 90, y: 150, grosor: 11 },
      { x: 100, y: 270, grosor: 11 },
      { x: 230, grosor: 11 },
      { x: 160, grosor: 8, giro: 10 },
    ],
    pines: [
      { x: 175, y: 165, tamano: 52, colores: naranja },
      { x: 285, y: 95, tamano: 34, colores: azul },
      { x: 120, y: 270, tamano: 34, colores: rosa },
      { x: 290, y: 290, tamano: 34, colores: menta },
    ],
    yo: { x: 250, y: 220 },
    etiquetas: [
      { texto: 'COSTA VERDE', x: 30, y: 260, giro: -78 },
      { texto: 'MALECÓN P. HARRIS', x: 200, y: 132 },
    ],
    fotos: [
      {
        foto: fotos.mercado,
        x: 20,
        y: 30,
        tamano: 130,
        etiqueta: 'Ferias · HOY',
        categoria: 'Ferias',
        nota: '650 m · Casona Ugarte',
      },
      {
        foto: fotos.jazz,
        x: 520,
        y: 0,
        tamano: 112,
        etiqueta: 'Jazz',
        categoria: 'Jazz',
        nota: '350 m · Azotea',
      },
      {
        foto: fotos.caminata,
        x: 10,
        y: 380,
        tamano: 104,
        etiqueta: 'Deporte',
        categoria: 'Deporte',
        nota: '1,2 km · Lomas',
      },
      {
        foto: fotos.arte,
        x: 530,
        y: 390,
        tamano: 118,
        etiqueta: 'Arte urbano',
        categoria: 'Arte urbano',
        nota: '900 m · Pasaje',
      },
    ],
    burbujas: [
      { x: 470, y: 60, tamano: 46 },
      { x: 110, y: 230, tamano: 22 },
      { x: 440, y: 530, tamano: 32 },
      { x: 600, y: 260, tamano: 18 },
    ],
    atribucion: { x: 145, y: 560, ancho: 400, tamano: 10 },
  },
};

function Gota({
  tamano,
  colores,
  style,
  indice,
}: {
  tamano: number;
  colores: [string, string];
  style: object;
  indice: number;
}) {
  return (
    <Flotante
      style={[styles.posicion, style]}
      amplitud={tamano * 0.18}
      duracion={2200 + indice * 450}
      retraso={indice * 300}
    >
      <View
        style={[
          styles.gota,
          {
            width: tamano,
            height: tamano,
            borderTopLeftRadius: tamano / 2,
            borderTopRightRadius: tamano / 2,
            borderBottomRightRadius: tamano / 2,
          },
          vertical(colores[0], colores[1]),
        ]}
      />
    </Flotante>
  );
}

// Ilustración de la bienvenida: mapa redondo con pines y fotos de planes alrededor. Es decoración
export function EscenaBienvenida({
  web = false,
  alTocarFoto,
  children,
}: {
  web?: boolean;
  // Si se pasa, cada foto se puede tocar y avisa su categoría
  alTocarFoto?: (categoria: string) => void;
  children?: React.ReactNode;
}) {
  const e = escenas[web ? 'web' : 'movil'];
  const { mapa } = e;
  const t = web ? 1.4 : 1;
  return (
    <View style={web ? styles.lienzoWeb : styles.lienzoMovil}>
      <View
        style={[
          styles.circulo,
          {
            left: mapa.x,
            top: mapa.y,
            width: mapa.tamano,
            height: mapa.tamano,
            borderRadius: mapa.tamano / 2,
            borderWidth: mapa.borde,
          },
          fondoCss('linear-gradient(160deg, #FFFAFA, #F1F8E8)'),
        ]}
      >
        <View
          style={[
            styles.mar,
            { left: e.mar.x, width: e.mar.ancho },
            vertical('#E6F5FD', '#A9D8F0'),
          ]}
        />
        {e.calles.map((c, i) => (
          <View
            key={i}
            style={[
              styles.calle,
              c.y !== undefined
                ? { left: c.x, right: 0, top: c.y, height: c.grosor }
                : { left: c.x, width: c.grosor, top: 0, bottom: 0 },
              c.giro ? { transform: [{ rotate: `${c.giro}deg` }] } : null,
            ]}
          />
        ))}
        {e.etiquetas?.map((l) => (
          <Text
            key={l.texto}
            style={[
              styles.etiquetaMapa,
              { left: l.x, top: l.y },
              l.giro ? { transform: [{ rotate: `${l.giro}deg` }] } : null,
            ]}
          >
            {l.texto}
          </Text>
        ))}
        {e.pines.map((p, i) => (
          <Gota
            key={i}
            indice={i}
            tamano={p.tamano}
            colores={p.colores}
            style={{ left: p.x, top: p.y }}
          />
        ))}
        <Pulso
          style={[
            styles.onda,
            { left: e.yo.x, top: e.yo.y, width: 14 * t, height: 14 * t, borderRadius: 7 * t },
          ]}
        />
        <View
          style={[
            styles.yo,
            {
              left: e.yo.x,
              top: e.yo.y,
              width: 14 * t,
              height: 14 * t,
              borderRadius: 7 * t,
            },
          ]}
        />
        <View
          style={[
            styles.reflejo,
            fondoCss('linear-gradient(180deg, rgba(255,255,255,0.8), rgba(255,255,255,0))'),
          ]}
        />
      </View>
      <Text
        style={[
          styles.atribucion,
          {
            left: e.atribucion.x,
            top: e.atribucion.y,
            width: e.atribucion.ancho,
            fontSize: e.atribucion.tamano,
          },
        ]}
      >
        © OpenStreetMap contributors
      </Text>
      {e.fotos.map((f, i) => {
        const cat = estiloDeCategoria(f.categoria);
        return (
          <Flotante
            key={f.etiqueta}
            style={[styles.foto, { left: f.x - 40, top: f.y, width: f.tamano + 80 }]}
            amplitud={web ? 12 : 7}
            deriva={i % 2 ? 4 : -4}
            giro={i % 2 ? 2 : -2}
            duracion={4200 + i * 700}
            retraso={i * 500}
          >
            <Elevable
              onPress={alTocarFoto ? () => alTocarFoto(f.categoria) : undefined}
              etiqueta={alTocarFoto ? `Ver planes de ${f.categoria}` : undefined}
              contenedor={styles.centroFoto}
              inclinacion={i % 2 ? 4 : -4}
            >
              {(progreso) => (
                <Animated.View
                  style={{
                    transform: [
                      {
                        scale: progreso.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }),
                      },
                    ],
                  }}
                >
                  <ImageBackground
                    source={f.foto}
                    resizeMode="cover"
                    style={[
                      styles.circuloFoto,
                      {
                        width: f.tamano,
                        height: f.tamano,
                        borderRadius: f.tamano / 2,
                        borderWidth: web ? 4 : 3,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.brilloFoto,
                        fondoCss(
                          'linear-gradient(180deg, rgba(255,255,255,0.75), rgba(255,255,255,0))',
                        ),
                      ]}
                    />
                  </ImageBackground>
                </Animated.View>
              )}
            </Elevable>
            <Text
              style={[
                styles.chip,
                {
                  backgroundColor: cat.fondo,
                  color: cat.texto,
                  fontSize: web ? 12 : 10,
                  marginTop: web ? -4 : -2,
                },
              ]}
              numberOfLines={1}
            >
              {f.etiqueta}
            </Text>
            <Text style={[styles.nota, { fontSize: web ? 12 : 10 }]}>{f.nota}</Text>
          </Flotante>
        );
      })}
      {e.burbujas.map((b, i) => (
        <BurbujaSuelta
          key={i}
          flotar
          indice={i}
          tamano={b.tamano}
          style={{ left: b.x, top: b.y, zIndex: 2 }}
        />
      ))}
      {children}
    </View>
  );
}

export function PastillaPlanes({
  texto,
  style,
  onPress,
}: {
  texto: string;
  style?: object;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={[styles.pastilla, vidrio, style]}
    >
      <View>
        <Pulso style={styles.ondaNaranja} duracion={1800} />
        <View style={styles.puntoNaranja} />
      </View>
      <Text style={styles.textoPastilla} numberOfLines={1}>
        {texto}
      </Text>
      {onPress ? <Text style={styles.flechaPastilla}>→</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  lienzoMovil: { width: 390, height: 430 },
  lienzoWeb: { width: 660, height: 600 },
  circulo: {
    position: 'absolute',
    overflow: 'hidden',
    borderColor: '#FFFFFF',
    boxShadow: '0px 20px 40px rgba(120, 90, 90, 0.22), inset 0px 0px 30px rgba(255,255,255,0.8)',
  },
  mar: {
    position: 'absolute',
    top: -20,
    bottom: -20,
    opacity: 0.9,
    transform: [{ rotate: '12deg' }],
  },
  calle: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    boxShadow: '0px 1px 2px rgba(0,0,0,0.05)',
  },
  etiquetaMapa: {
    position: 'absolute',
    fontFamily: fonts.extrabold,
    fontSize: 10,
    letterSpacing: 1,
    color: '#5A8FB0',
  },
  gota: {
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    transform: [{ rotate: '-45deg' }],
    boxShadow: '0px 5px 10px rgba(0,0,0,0.18)',
  },
  posicion: { position: 'absolute' },
  onda: { position: 'absolute', backgroundColor: '#D9483F' },
  centroFoto: { alignItems: 'center' },
  yo: {
    position: 'absolute',
    backgroundColor: '#D9483F',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    boxShadow: '0px 0px 0px 10px rgba(217,72,63,0.18)',
  },
  reflejo: {
    position: 'absolute',
    left: '14%',
    top: '5%',
    width: '60%',
    height: '34%',
    borderRadius: 999,
  },
  atribucion: {
    position: 'absolute',
    textAlign: 'center',
    fontFamily: fonts.semibold,
    color: '#9A8893',
  },
  foto: { position: 'absolute', alignItems: 'center', zIndex: 3 },
  circuloFoto: {
    overflow: 'hidden',
    borderColor: '#FFFFFF',
    boxShadow: '0px 10px 20px rgba(120,90,90,0.25)',
  },
  brilloFoto: {
    position: 'absolute',
    left: '12%',
    top: '6%',
    width: '55%',
    height: '35%',
    borderRadius: 999,
  },
  chip: {
    fontFamily: fonts.bold,
    paddingVertical: 5,
    paddingHorizontal: 11,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    boxShadow: '0px 3px 6px rgba(0,0,0,0.08)',
  },
  nota: {
    fontFamily: fonts.bold,
    color: '#7A6874',
    marginTop: 2,
    textAlign: 'center',
  },
  pastilla: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 999,
    gap: 8,
  },
  puntoNaranja: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EE8F3A',
    boxShadow: '0px 0px 0px 4px rgba(238,143,58,0.2)',
  },
  textoPastilla: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 12, color: '#3A2E39' },
  flechaPastilla: { fontFamily: fonts.extrabold, fontSize: 13, color: '#E2704F' },
  ondaNaranja: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EE8F3A',
  },
});

// Foto dentro de una burbuja de vidrio (login y recuperar contraseña)
export function BurbujaFoto({
  foto,
  tamano,
  relleno = 7,
  tinte = 'cielo',
  style,
}: {
  foto: ImageSourcePropType;
  tamano: number;
  relleno?: number;
  tinte?: 'cielo' | 'lila' | 'menta';
  style?: object;
}) {
  const t = tintes[tinte];
  return (
    <View
      style={[
        estilosBurbuja.burbuja,
        { padding: relleno, borderRadius: (tamano + relleno * 2) / 2 },
        fondoCss(
          `radial-gradient(circle at 30% 25%, rgba(255,255,255,0.95), rgba(255,255,255,0.45) 40%, ${t.medio} 75%, rgba(255,255,255,0.7))`,
        ),
        { boxShadow: t.sombra },
        style,
      ]}
    >
      <ImageBackground
        source={foto}
        resizeMode="cover"
        style={{ width: tamano, height: tamano, borderRadius: tamano / 2, overflow: 'hidden' }}
      />
      <View style={estilosBurbuja.reflejo} />
    </View>
  );
}

const tintes = {
  cielo: {
    medio: 'rgba(200,230,250,0.35)',
    sombra: '0px 14px 26px rgba(90,150,170,0.25), inset -6px -8px 14px rgba(120,190,220,0.3)',
  },
  lila: {
    medio: 'rgba(220,205,250,0.35)',
    sombra: '0px 18px 34px rgba(140,110,190,0.25), inset -6px -8px 14px rgba(170,140,220,0.3)',
  },
  menta: {
    medio: 'rgba(190,235,225,0.35)',
    sombra: '0px 16px 30px rgba(80,160,150,0.25), inset -6px -8px 14px rgba(110,200,190,0.3)',
  },
};

const estilosBurbuja = StyleSheet.create({
  burbuja: {
    position: 'absolute',
    zIndex: 3,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  reflejo: {
    position: 'absolute',
    left: '18%',
    top: '9%',
    width: '40%',
    height: '22%',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.85)',
    transform: [{ rotate: '-20deg' }],
  },
});

// Destellos de luz y nubes blancas del cielo de las vistas
export function Rayo({
  x,
  y,
  ancho,
  alto,
  giro,
}: {
  x: number;
  y: number;
  ancho: number;
  alto: number;
  giro: number;
}) {
  return (
    <View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: x,
          top: y,
          width: ancho,
          height: alto,
          borderRadius: 60,
          transformOrigin: 'top',
          transform: [{ rotate: `${giro}deg` }],
        },
        fondoCss('linear-gradient(180deg, rgba(255,255,255,0.72), rgba(255,255,255,0))'),
      ]}
    />
  );
}

export function Nube({ x, y, ancho, alto }: { x: number; y: number; ancho: number; alto: number }) {
  return (
    <View
      pointerEvents="none"
      style={[
        { position: 'absolute', left: x, top: y, width: ancho, height: alto, borderRadius: 999 },
        fondoCss(
          'radial-gradient(ellipse, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.7) 45%, rgba(255,255,255,0) 70%)',
        ),
      ]}
    />
  );
}
