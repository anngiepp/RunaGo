import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useEsMovil } from '@/hooks/useEsMovil';
import { eliminarRuta, listarMisRutas } from '@/services/organizador';
import { fonts, vertical, vidrio } from '@/theme';
import type { MiRuta } from '@/types';
import { Alerta } from './Alerta';
import { Brillo } from './Brillo';
import { Button } from './Button';
import { Cargando } from './Cargando';
import { Icono } from './Icono';
import { AvatarManzana } from './AvatarManzana';
import { EtiquetaOrganizador, NavOrganizador, SalirDiscreto } from './NavOrganizador';
import { PortadaEvento } from './PortadaEvento';
import { Screen } from './Screen';
import { EtiquetaDuracion } from './TarjetaRuta';
import { Titulo } from './Titulo';

function TarjetaMiRuta({
  ruta,
  onEliminada,
}: {
  ruta: MiRuta;
  onEliminada: (nombre: string) => void;
}) {
  const [confirmar, setConfirmar] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [error, setError] = useState('');

  async function eliminar() {
    setEliminando(true);
    try {
      await eliminarRuta(ruta.id);
      onEliminada(ruta.nombre);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos eliminar la ruta');
      setEliminando(false);
      setConfirmar(false);
    }
  }

  const primera = ruta.eventos[0];

  return (
    <View style={[styles.tarjeta, vidrio]}>
      <View style={styles.fila}>
        <PortadaEvento
          imagenUrl={primera?.imagenUrl ?? null}
          categoria={primera?.categoria?.nombre ?? ''}
          style={styles.foto}
          tamanoIcono={26}
        />
        <View style={styles.flex}>
          <View style={styles.etiquetas}>
            {ruta.visible ? (
              <EtiquetaDuracion tipo={ruta.tipo} />
            ) : (
              <View style={styles.oculta}>
                <Text style={styles.textoOculta}>No se muestra</Text>
              </View>
            )}
          </View>
          <Text style={styles.nombre} numberOfLines={2}>
            {ruta.nombre}
          </Text>
          <Text style={styles.paradas} numberOfLines={2}>
            {ruta.eventos.length > 0
              ? ruta.eventos.map((e) => e.titulo).join(' → ')
              : 'Sus eventos ya pasaron'}
          </Text>
        </View>
      </View>
      {!ruta.visible ? (
        <Text style={styles.aviso}>
          Sus eventos ya pasaron o no entran en una semana. Edítala con eventos próximos para que
          vuelva a salir.
        </Text>
      ) : null}
      <View style={styles.datos}>
        <View style={styles.dato}>
          <Icono nombre="plan" tamano={13} color="#9A8893" />
          <Text style={styles.textoDato}>{ruta.guardadas} la guardaron</Text>
        </View>
        <View style={styles.dato}>
          <Icono nombre="plus" tamano={13} color="#9A8893" />
          <Text style={styles.textoDato}>
            {ruta.vecesAgregada} {ruta.vecesAgregada === 1 ? 'vez' : 'veces'} en un plan
          </Text>
        </View>
      </View>
      {error ? <Alerta mensaje={error} /> : null}
      {confirmar ? (
        <View style={styles.acciones}>
          <Text style={[styles.pregunta, styles.flex]}>¿Eliminar esta ruta?</Text>
          <Button
            titulo="No"
            variante="secundario"
            tamano="sm"
            onPress={() => setConfirmar(false)}
          />
          <Button titulo="Sí, eliminar" tamano="sm" cargando={eliminando} onPress={eliminar} />
        </View>
      ) : (
        <View style={styles.acciones}>
          <Button
            titulo="Editar"
            variante="secundario"
            tamano="sm"
            iconoIzquierda="pen"
            onPress={() => router.push(`/organizador/ruta/${ruta.id}` as never)}
          />
          <Button
            titulo="Eliminar"
            variante="contorno"
            tamano="sm"
            iconoIzquierda="trash"
            onPress={() => setConfirmar(true)}
          />
        </View>
      )}
    </View>
  );
}

// "Mis rutas" del organizador: recorridos con sus eventos que salen en Rutas → De organizadores
export function MisRutas() {
  const esMovil = useEsMovil();
  const [rutas, setRutas] = useState<MiRuta[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  const cargar = useCallback(() => {
    listarMisRutas()
      .then((lista) => {
        setRutas(lista);
        setError('');
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setCargando(false));
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  const crear = () => router.push('/organizador/ruta/nueva' as never);

  return (
    <View style={styles.flex}>
      <Screen
        tono="azul"
        pestanas
        anchoMaximo={esMovil ? undefined : 1440}
        estiloContenido={esMovil ? styles.contenidoMovil : styles.contenidoWeb}
      >
        {esMovil ? (
          <View style={styles.barraMovil}>
            <EtiquetaOrganizador />
            <View style={styles.accionesCabecera}>
              <SalirDiscreto />
              <AvatarManzana tamano={48} />
            </View>
          </View>
        ) : null}
        <View style={styles.cabecera}>
          <View style={styles.flex}>
            <Titulo texto="Mis" acento="rutas" color="lila" tamano={esMovil ? 30 : 44} />
            <Text style={[styles.intro, esMovil && styles.introMovil]}>
              {esMovil
                ? 'Junta tus eventos en recorridos para que más gente los viva.'
                : 'Arma recorridos con tus eventos para que más gente los viva uno tras otro. Salen en Rutas → De organizadores, con tu nombre.'}
            </Text>
          </View>
          {/* Sin rutas, el botón grande está en el mensaje de abajo */}
          {rutas.length > 0 ? (
            <Button
              titulo={esMovil ? 'Crear' : 'Crear ruta'}
              tamano={esMovil ? 'sm' : undefined}
              iconoIzquierda="plus"
              onPress={crear}
            />
          ) : null}
        </View>

        {exito ? <Alerta tipo="exito" mensaje={exito} /> : null}
        {error ? <Alerta mensaje={error} /> : null}
        {cargando ? <Cargando mensaje="Cargando tus rutas..." /> : null}

        {!cargando && !error && rutas.length === 0 ? (
          <View style={styles.vacio}>
            <View style={[styles.ilustracion, vertical('#EFE6FD', '#C9ADF5')]}>
              <Brillo />
              <Icono nombre="route" tamano={48} color="#3A2E39" grosor={1.8} />
            </View>
            <Text style={styles.tituloVacio}>Todavía no tienes rutas</Text>
            <Text style={styles.textoVacio}>
              Junta 2 a 4 de tus eventos de la semana, ponle nombre y aparecerá para los
              exploradores.
            </Text>
            <Button titulo="Crear mi primera ruta" iconoIzquierda="plus" onPress={crear} />
          </View>
        ) : null}

        <View style={[styles.lista, !esMovil && styles.listaWeb]}>
          {rutas.map((ruta) => (
            <View key={ruta.id} style={!esMovil && styles.tercio}>
              <TarjetaMiRuta
                ruta={ruta}
                onEliminada={(nombre) => {
                  setExito(`Eliminamos "${nombre}"`);
                  cargar();
                }}
              />
            </View>
          ))}
        </View>
      </Screen>
      <NavOrganizador activa="rutas" />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  contenidoMovil: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 120, gap: 14 },
  contenidoWeb: { paddingHorizontal: 56, paddingBottom: 40, gap: 22 },
  cabecera: { flexDirection: 'row', alignItems: 'flex-end', gap: 20 },
  barraMovil: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  accionesCabecera: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  introMovil: { fontSize: 13, lineHeight: 19 },
  intro: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    lineHeight: 20,
    color: '#7A6874',
    marginTop: 6,
  },
  lista: { gap: 14 },
  listaWeb: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
  tercio: { width: '31.9%' },
  tarjeta: { borderRadius: 24, padding: 14, gap: 12 },
  fila: { flexDirection: 'row', gap: 12 },
  foto: { width: 84, height: 84, borderRadius: 18, borderWidth: 2, borderColor: '#FFFFFF' },
  etiquetas: { flexDirection: 'row', gap: 6 },
  oculta: {
    alignSelf: 'flex-start',
    paddingVertical: 3,
    paddingHorizontal: 9,
    borderRadius: 999,
    backgroundColor: '#F1ECEF',
  },
  textoOculta: { fontFamily: fonts.extrabold, fontSize: 10.5, color: '#7A6874' },
  nombre: { fontFamily: fonts.extrabold, fontSize: 16, color: '#3A2E39', marginTop: 6 },
  paradas: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 17,
    color: '#7A6874',
    marginTop: 3,
  },
  aviso: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 17,
    color: '#8A5A00',
    backgroundColor: '#FFF4DC',
    padding: 10,
    borderRadius: 14,
  },
  datos: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  dato: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  textoDato: { fontFamily: fonts.bold, fontSize: 12, color: '#7A6874' },
  acciones: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pregunta: { fontFamily: fonts.extrabold, fontSize: 13, color: '#3A2E39' },
  vacio: {
    minHeight: 320,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 24,
  },
  ilustracion: {
    width: 110,
    height: 110,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    marginBottom: 6,
  },
  tituloVacio: { fontFamily: fonts.extrabold, fontSize: 21, color: '#3A2E39', textAlign: 'center' },
  textoVacio: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: '#7A6874',
    textAlign: 'center',
    maxWidth: 420,
  },
});
