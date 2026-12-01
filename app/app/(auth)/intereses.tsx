import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alerta, Brillo, Button, Cargando, Fondo, Icono, Logo, Titulo } from '@/components';
import { useAuth } from '@/context/AuthContext';
import { useEsMovil } from '@/hooks/useEsMovil';
import { estiloDeCategoria } from '@/lib/categorias';
import { guardarIntereses, listarIntereses } from '@/services/intereses';
import { fonts, layout, vertical, vidrio } from '@/theme';
import type { Categoria } from '@/types';

const MINIMO = 3;

function listaDeNombres(nombres: string[]) {
  if (nombres.length <= 1) return nombres.join('');
  return `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`;
}

function TarjetaInteres({
  categoria,
  elegida,
  onPress,
  web,
}: {
  categoria: Categoria;
  elegida: boolean;
  onPress: () => void;
  web: boolean;
}) {
  const cat = estiloDeCategoria(categoria.nombre);
  const t = web ? 62 : 44;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: elegida }}
      accessibilityLabel={categoria.nombre}
      style={[
        styles.tarjeta,
        web ? styles.tarjetaWeb : styles.tarjetaMovil,
        elegida ? [vertical('#F4FBE8', '#E6F6D2'), styles.elegida] : vidrio,
      ]}
    >
      {elegida ? (
        <View style={[styles.marca, vertical('#A8DC6C', '#5EA832')]}>
          <Icono nombre="check" tamano={web ? 12 : 11} color="#FFFFFF" grosor={3.2} />
        </View>
      ) : null}
      <View
        style={[
          styles.tile,
          { width: t, height: t, borderRadius: t * 0.32 },
          vertical(cat.mosaico[0], cat.mosaico[1]),
        ]}
      >
        <Brillo />
        <Icono nombre={cat.icono} tamano={t * 0.46} color="#2F2A3A" />
      </View>
      <Text style={[styles.nombre, web && styles.nombreWeb]} numberOfLines={1}>
        {categoria.nombre}
      </Text>
    </Pressable>
  );
}

export default function InteresesScreen() {
  const esMovil = useEsMovil();
  const { actualizarUsuario, cerrarSesion } = useAuth();
  const [intereses, setIntereses] = useState<Categoria[]>([]);
  const [elegidos, setElegidos] = useState<number[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [errorGuardar, setErrorGuardar] = useState('');

  const cargar = useCallback(() => {
    return listarIntereses()
      .then((lista) => {
        setIntereses(lista);
        setErrorCarga('');
      })
      .catch((e: Error) => setErrorCarga(e.message))
      .finally(() => setCargando(false));
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  function reintentar() {
    setCargando(true);
    cargar();
  }

  function alternar(id: number) {
    setElegidos((actuales) =>
      actuales.includes(id) ? actuales.filter((x) => x !== id) : [...actuales, id],
    );
  }

  async function continuar() {
    setGuardando(true);
    setErrorGuardar('');
    try {
      actualizarUsuario(await guardarIntereses(elegidos));
    } catch (e) {
      setErrorGuardar(e instanceof Error ? e.message : 'No pudimos guardar tus intereses');
      setGuardando(false);
    }
  }

  const faltan = MINIMO - elegidos.length;
  const listo = faltan <= 0;
  const nombres = intereses.filter((i) => elegidos.includes(i.id)).map((i) => i.nombre);
  const textoEstado = listo
    ? 'elegidos · puedes cambiarlos en tu perfil'
    : `Elige ${faltan === 1 ? '1 más' : `${faltan} más`} para continuar`;

  const progreso = (
    <View>
      <View style={styles.filaProgreso}>
        <Text style={styles.ultimoPaso}>Último paso</Text>
        <Text style={styles.pasoNumero}>2 de 2</Text>
      </View>
      <View style={styles.barra}>
        <View style={[styles.relleno, vertical('#8EC94F', '#B9E58A')]} />
      </View>
    </View>
  );

  const grilla = cargando ? (
    <Cargando mensaje="Cargando intereses..." />
  ) : errorCarga ? (
    <View style={styles.gap}>
      <Alerta mensaje={errorCarga} />
      <Button
        titulo="Reintentar"
        variante="secundario"
        iconoIzquierda="retry"
        onPress={reintentar}
      />
    </View>
  ) : (
    <View style={[styles.grilla, !esMovil && styles.grillaWeb]}>
      {intereses.map((i) => (
        <TarjetaInteres
          key={i.id}
          categoria={i}
          elegida={elegidos.includes(i.id)}
          onPress={() => alternar(i.id)}
          web={!esMovil}
        />
      ))}
    </View>
  );

  const contador = (
    <View style={[styles.numero, listo ? vertical('#A8DC6C', '#5EA832') : styles.numeroVacio]}>
      <Text style={[styles.textoNumero, !listo && styles.textoNumeroVacio]}>{elegidos.length}</Text>
    </View>
  );

  const salir = (
    <Text style={styles.salir} onPress={cerrarSesion}>
      Salir por ahora
    </Text>
  );

  if (esMovil) {
    return (
      <View style={styles.raiz}>
        <Fondo
          tono="cielo"
          burbujas={[
            { tamano: 50, x: -20, y: 60 },
            { tamano: 40, x: 362, y: 400 },
            { tamano: 30, x: 4, y: 820 },
          ]}
        />
        <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
          <ScrollView contentContainerStyle={styles.scrollMovil}>
            <View style={styles.cabeceraMovil}>
              <Pressable
                onPress={cerrarSesion}
                accessibilityRole="button"
                accessibilityLabel="Salir"
                style={[styles.redondo, vidrio]}
              >
                <Brillo redondo />
                <Icono nombre="back" tamano={19} color="#3A2E39" />
              </Pressable>
              <Logo />
              <View style={styles.redondoVacio} />
            </View>
            {progreso}
            <View>
              <Titulo texto="¿Qué te" acento="mueve?" color="cielo" tamano={27} />
              <Text style={styles.intro}>
                Elige al menos {MINIMO} y te recomendamos planes a tu medida.
              </Text>
            </View>
            {grilla}
            {cargando || errorCarga ? null : (
              <View style={styles.gap}>
                {errorGuardar ? <Alerta mensaje={errorGuardar} /> : null}
                <View style={styles.estado}>
                  {listo ? contador : null}
                  <Text style={[styles.textoEstado, listo && styles.textoListo]}>
                    {textoEstado}
                  </Text>
                </View>
                <Button
                  titulo="Listo, vamos a explorar →"
                  tamano="lg"
                  deshabilitado={!listo}
                  cargando={guardando}
                  onPress={continuar}
                />
                {salir}
              </View>
            )}
          </ScrollView>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.raiz}>
      <Fondo
        tono="cielo"
        burbujas={[
          { tamano: 90, x: '91%', y: 60 },
          { tamano: 40, x: 30, y: 740 },
          { tamano: 50, x: '94%', y: 790 },
          { tamano: 28, x: '48%', y: 810 },
        ]}
      />
      <ScrollView contentContainerStyle={styles.scrollWeb}>
        <View style={styles.cabeceraWeb}>
          <Pressable
            onPress={cerrarSesion}
            accessibilityRole="button"
            style={[styles.pastilla, vidrio]}
          >
            <Brillo />
            <Text style={styles.textoPastilla}>← Atrás</Text>
          </Pressable>
          <View style={styles.logoCentro}>
            <Logo />
          </View>
        </View>
        <View style={styles.principal}>
          <View style={styles.izquierda}>
            {progreso}
            <Titulo
              texto="¿Qué te"
              acento="mueve?"
              color="cielo"
              tamano={58}
              saltoAntes
              style={styles.tituloWeb}
            />
            <Text style={styles.introWeb}>
              Elige al menos {MINIMO} y te recomendamos planes a tu medida. Puedes cambiarlos cuando
              quieras desde tu perfil.
            </Text>
            {cargando || errorCarga ? null : (
              <>
                <View style={[styles.resumen, vidrio]}>
                  {contador}
                  <View style={styles.flex}>
                    <Text style={styles.tituloResumen}>
                      {listo
                        ? `${elegidos.length} intereses elegidos`
                        : `Elige ${faltan === 1 ? '1 más' : `${faltan} más`} para continuar`}
                    </Text>
                    <Text style={styles.textoResumen} numberOfLines={2}>
                      {nombres.length > 0 ? listaDeNombres(nombres) : 'Aún no eliges ninguno.'}
                    </Text>
                  </View>
                </View>
                {errorGuardar ? <Alerta mensaje={errorGuardar} /> : null}
                <Button
                  titulo="Listo, vamos a explorar →"
                  tamano="lg"
                  deshabilitado={!listo}
                  cargando={guardando}
                  onPress={continuar}
                />
                {salir}
              </>
            )}
          </View>
          <View style={styles.derecha}>{grilla}</View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Recorta los adornos que quedan fuera de la pantalla (si no, la página entera hace scroll)
  raiz: { flex: 1, overflow: 'hidden' },
  flex: { flex: 1, minWidth: 0 },
  gap: { gap: 10 },
  scrollMovil: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 24, gap: 16 },
  cabeceraMovil: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  redondo: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  redondoVacio: { width: 42 },
  filaProgreso: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  ultimoPaso: { fontFamily: fonts.extrabold, fontSize: 12.5, color: '#4E8A2A' },
  pasoNumero: { fontFamily: fonts.extrabold, fontSize: 12.5, color: '#7A6874' },
  barra: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.7)',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  relleno: { width: '100%', height: '100%', borderRadius: 3 },
  intro: { fontFamily: fonts.semibold, fontSize: 12.5, color: '#7A6874', marginTop: 6 },
  grilla: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  grillaWeb: { gap: 18 },
  tarjeta: { alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
  tarjetaMovil: { width: '30%', flexGrow: 1, height: 88, borderRadius: 20, gap: 7 },
  tarjetaWeb: { width: 158, height: 150, borderRadius: 26, gap: 12 },
  elegida: {
    borderWidth: 2.5,
    borderColor: '#8EC94F',
    boxShadow: '0px 8px 18px rgba(110,180,60,0.22)',
  },
  marca: {
    position: 'absolute',
    right: 10,
    top: 10,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    zIndex: 2,
  },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    boxShadow: '0px 6px 12px rgba(0,0,0,0.1), inset 0px -5px 10px rgba(0,0,0,0.06)',
  },
  nombre: { fontFamily: fonts.extrabold, fontSize: 11, color: '#3A2E39', paddingHorizontal: 4 },
  nombreWeb: { fontSize: 13.5 },
  estado: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
  },
  numero: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  numeroVacio: { backgroundColor: '#EEF1F4' },
  textoNumero: { fontFamily: fonts.extrabold, fontSize: 12, color: '#FFFFFF' },
  textoNumeroVacio: { color: '#7A6874' },
  textoEstado: { fontFamily: fonts.extrabold, fontSize: 12.5, color: '#7A6874' },
  textoListo: { color: '#2E5A12' },
  salir: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: '#7A6874',
    textAlign: 'center',
    marginTop: 4,
  },
  scrollWeb: { flexGrow: 1, paddingBottom: 40 },
  cabeceraWeb: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 56,
  },
  logoCentro: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  pastilla: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 999,
    overflow: 'hidden',
    zIndex: 2,
  },
  textoPastilla: { fontFamily: fonts.bold, fontSize: 13, color: '#3A2E39' },
  principal: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 56,
    paddingHorizontal: 78,
    maxWidth: layout.anchoWeb,
    width: '100%',
    alignSelf: 'center',
  },
  izquierda: { width: 366, gap: 18 },
  tituloWeb: { marginTop: 12 },
  introWeb: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 23, color: '#7A6874' },
  resumen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 22,
    paddingVertical: 16,
    paddingHorizontal: 18,
  },
  tituloResumen: { fontFamily: fonts.extrabold, fontSize: 13.5, color: '#3A2E39' },
  textoResumen: { fontFamily: fonts.semibold, fontSize: 11.5, color: '#7A6874', marginTop: 2 },
  derecha: { flex: 1, minWidth: 0 },
});
