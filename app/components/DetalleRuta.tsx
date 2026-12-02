import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { useFavoritos } from '@/context/FavoritosContext';
import { ApiError, esLimitePlan } from '@/lib/api';
import { volver } from '@/lib/navegacion';
import { cambiarPlan } from '@/services/favoritos';
import { guardarRuta, quitarRuta } from '@/services/rutas';
import { fondoCss, fonts, vidrio } from '@/theme';
import { useEsMovil } from '@/hooks/useEsMovil';
import type { Evento, TipoRuta, Tramo } from '@/types';
import { AccionesMapa } from './AccionesMapa';
import { Alerta } from './Alerta';
import { AlertaLimite } from './AlertaLimite';
import { Button } from './Button';
import { ListaParadas } from './ListaParadas';
import { CabeceraExplorador } from './BarraPestanas';
import { Brillo } from './Brillo';
import { Fondo } from './Fondo';
import { Icono } from './Icono';
import { Insignia } from './Insignia';
import { MapaRuta } from './MapaRuta';
import { Autor, EtiquetaDuracion } from './TarjetaRuta';
import { Titulo } from './Titulo';

export type ResultadoAgregar = { agregados: number; yaEstaban: number };

type Props = {
  nombre: string;
  descripcion: string;
  motivo?: string;
  creadaPor: string;
  deOrganizador?: boolean;
  eventos: Evento[];
  tramos: Tramo[];
  minutosTotales: number;
  tipo: TipoRuta;
  dias: number;
  // Solo las rutas populares tienen id y se pueden guardar
  rutaId?: number;
  esGuardada?: boolean;
  guardadas?: number;
  enPlan?: boolean; // lo que dice la API (las sugeridas se calculan con sus eventos)
  onAgregarPlan: () => Promise<ResultadoAgregar>;
  onQuitarPlan?: () => Promise<number>;
};

function mensajeAgregados({ agregados, yaEstaban }: ResultadoAgregar) {
  const partes = [];
  if (agregados > 0) {
    partes.push(`Agregamos ${agregados} ${agregados === 1 ? 'evento' : 'eventos'} a tu plan`);
  }
  if (yaEstaban > 0) {
    partes.push(
      `${yaEstaban} ${yaEstaban === 1 ? 'ya estaba' : 'ya estaban'}${agregados === 0 ? ' en tu plan' : ''}`,
    );
  }
  return partes.join(' · ');
}

export function DetalleRuta({
  nombre,
  descripcion,
  motivo,
  creadaPor,
  deOrganizador,
  eventos,
  tramos,
  minutosTotales,
  tipo,
  dias,
  rutaId,
  esGuardada = false,
  guardadas = 0,
  enPlan: enPlanApi,
  onAgregarPlan,
  onQuitarPlan,
}: Props) {
  const { cerrarSesion } = useAuth();
  const esMovil = useEsMovil();
  const { recargar, estaEnPlan } = useFavoritos();
  // Lo que pasó en esta pantalla manda sobre lo que llegó al abrirla
  const [enPlanAhora, setEnPlanAhora] = useState<boolean>();
  const [guardada, setGuardada] = useState(esGuardada);
  const [totalGuardadas, setTotalGuardadas] = useState(guardadas);
  const [guardando, setGuardando] = useState(false);
  const [agregando, setAgregando] = useState(false);
  const [exito, setExito] = useState('');
  const [error, setError] = useState('');
  const [limite, setLimite] = useState(false);
  const [sinSesion, setSinSesion] = useState(false);

  function mostrarError(e: unknown, porDefecto: string) {
    if (e instanceof ApiError && e.status === 401) {
      setSinSesion(true);
      return;
    }
    setLimite(esLimitePlan(e));
    setError(e instanceof Error ? e.message : porDefecto);
  }

  function limpiar() {
    setExito('');
    setError('');
    setSinSesion(false);
  }

  async function agregar() {
    limpiar();
    setAgregando(true);
    try {
      const resultado = await onAgregarPlan();
      recargar();
      setEnPlanAhora(true);
      setExito(mensajeAgregados(resultado));
    } catch (e) {
      mostrarError(e, 'No pudimos agregar la ruta a tu plan');
    } finally {
      setAgregando(false);
    }
  }

  // Deshace "Agregar a mi plan": saca del plan los eventos de esta ruta
  async function quitarDelPlan() {
    limpiar();
    setAgregando(true);
    try {
      let quitados: number;
      if (onQuitarPlan) {
        quitados = await onQuitarPlan();
      } else {
        const enElPlan = eventos.filter((e) => estaEnPlan(e.id) || enPlanAhora);
        await Promise.all(enElPlan.map((e) => cambiarPlan(e.id, false)));
        quitados = enElPlan.length;
      }
      recargar();
      setEnPlanAhora(false);
      setExito(`Quitamos ${quitados} ${quitados === 1 ? 'evento' : 'eventos'} de tu plan`);
    } catch (e) {
      mostrarError(e, 'No pudimos quitar la ruta de tu plan');
    } finally {
      setAgregando(false);
    }
  }

  async function alternarGuardada() {
    if (!rutaId) return;
    limpiar();
    setGuardando(true);
    try {
      if (guardada) {
        await quitarRuta(rutaId);
        setGuardada(false);
        setTotalGuardadas((total) => Math.max(0, total - 1));
      } else {
        await guardarRuta(rutaId);
        setGuardada(true);
        setTotalGuardadas((total) => total + 1);
      }
    } catch (e) {
      mostrarError(e, 'No pudimos guardar la ruta');
    } finally {
      setGuardando(false);
    }
  }

  const palabras = nombre.split(' ');
  const ultima = palabras.pop() ?? '';
  const categorias = Array.from(new Set(eventos.map((e) => e.categoria.nombre))).slice(0, esMovil ? 2 : 3);
  const totalKm = tramos.reduce((suma, t) => suma + t.distanciaKm, 0);
  const hayTransporte = tramos.some((t) => t.modo !== 'A_PIE');

  const avisos = (
    <>
      {exito ? (
        <View style={[styles.exito, vidrio]}>
          <View style={[styles.check, fondoCss('radial-gradient(circle at 35% 30%, #FFFFFF, #A8DC6C 45%, #5EA832)')]}>
            <Icono nombre="check" tamano={17} color="#FFFFFF" grosor={3} />
          </View>
          <Text style={styles.textoExito}>{exito}</Text>
          <Button titulo="Ver mi plan" tamano="sm" onPress={() => router.navigate('/plan')} />
        </View>
      ) : null}
      {error ? limite ? <AlertaLimite mensaje={error} /> : <Alerta mensaje={error} /> : null}
      {sinSesion ? (
        <View style={styles.aviso}>
          <Alerta mensaje="Inicia sesión para guardar rutas o agregarlas a tu plan." />
          <Button titulo="Iniciar sesión" variante="contorno" onPress={cerrarSesion} />
        </View>
      ) : null}
    </>
  );

  const etiquetas = (
    <View style={styles.filaEtiquetas}>
      <Autor creadaPor={creadaPor} deOrganizador={deOrganizador} />
      <EtiquetaDuracion tipo={tipo} chica={false} />
      {categorias.map((c) => (
        <Insignia key={c} texto={c} />
      ))}
      {motivo ? (
        <View style={styles.motivo}>
          <Icono nombre="spark" tamano={12} color="#4B2F86" />
          <Text style={styles.textoMotivo}>{motivo}</Text>
        </View>
      ) : null}
    </View>
  );

  const datos = (
    <View style={styles.datos}>
      <View style={styles.dato}>
        <Icono nombre="stop" tamano={13} color="#9A8893" />
        <Text style={styles.textoDato}>{eventos.length} {eventos.length === 1 ? 'parada' : 'paradas'}</Text>
      </View>
      <View style={styles.dato}>
        <Icono nombre={tipo === 'UN_DIA' ? 'sun' : 'cal'} tamano={13} color="#9A8893" />
        <Text style={styles.textoDato}>{tipo === 'UN_DIA' ? 'Un día' : `${dias} días`}</Text>
      </View>
      {totalKm > 0 ? (
        <View style={styles.dato}>
          <Icono nombre="route" tamano={13} color="#9A8893" />
          <Text style={styles.textoDato}>{totalKm.toFixed(1).replace('.', ',')} km</Text>
        </View>
      ) : null}
      {minutosTotales > 0 ? (
        <View style={styles.dato}>
          <Icono nombre={hayTransporte ? 'bus' : 'walk'} tamano={13} color="#9A8893" />
          <Text style={styles.textoDato}>{minutosTotales} min de traslados</Text>
        </View>
      ) : null}
      {rutaId ? (
        <View style={styles.dato}>
          <Icono nombre="plan" tamano={13} color="#9A8893" />
          <Text style={styles.textoDato}>{totalGuardadas} {totalGuardadas === 1 ? 'la guardó' : 'la guardaron'}</Text>
        </View>
      ) : null}
    </View>
  );

  const botonGuardar = rutaId ? (
    <Button
      titulo={guardada ? 'Guardada' : esMovil ? 'Guardar' : 'Guardar ruta'}
      variante="rosa"
      iconoIzquierda="plan"
      colorIcono="#D9483F"
      rellenoIcono={guardada ? '#D9483F' : undefined}
      cargando={guardando}
      onPress={alternarGuardada}
    />
  ) : null;

  // Cuando todos sus eventos ya están en el plan, el botón cambia para poder deshacerlo
  const enPlan = enPlanAhora ?? enPlanApi ?? (eventos.length > 0 && eventos.every((e) => estaEnPlan(e.id)));
  const botonAgregar = enPlan ? (
    <Button titulo="Quitar de mi plan" variante="secundario" iconoIzquierda="x" cargando={agregando} onPress={quitarDelPlan} />
  ) : (
    <Button titulo="Agregar a mi plan" iconoIzquierda="plus" cargando={agregando} onPress={agregar} />
  );

  const paradas =
    eventos.length === 0 ? (
      <Alerta mensaje="Esta ruta ya no tiene eventos próximos." />
    ) : (
      <ListaParadas paradas={eventos} tramos={tramos} onError={setError} grande={!esMovil} />
    );

  if (esMovil) {
    return (
      <View style={styles.flex}>
        <Fondo tono="lavanda" />
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.zonaMapa}>
            {eventos.length > 0 ? <MapaRuta paradas={eventos} tramos={tramos} style={StyleSheet.absoluteFill} ancho={390} alto={250} /> : null}
            <SafeAreaView edges={['top']} style={styles.barraMapa}>
              <Pressable onPress={volver} accessibilityRole="button" accessibilityLabel="Volver" style={[styles.redondo, vidrio]}>
                <Brillo redondo />
                <Icono nombre="back" tamano={19} color="#3A2E39" />
              </Pressable>
            </SafeAreaView>
          </View>
          <View style={[styles.hoja, fondoCss('linear-gradient(180deg, rgba(253,250,255,0.98), rgba(255,247,242,0.96))')]}>
            <View style={styles.filaHoja}>
              <View style={styles.flex}>{etiquetas}</View>
            </View>
            <Titulo texto={palabras.join(' ')} acento={ultima} color="lila" tamano={23} />
            {descripcion ? <Text style={styles.descripcion}>{descripcion}</Text> : null}
            {datos}
            {eventos.length > 0 ? <AccionesMapa paradas={eventos} onError={setError} sinNota /> : null}
            {paradas}
            {tramos.length > 0 ? (
              <Text style={styles.nota}>Los tiempos son estimados, en línea recta. Toca un tramo para verlo en transporte público.</Text>
            ) : null}
            {avisos}
          </View>
        </ScrollView>
        {eventos.length > 0 ? (
          <SafeAreaView edges={['bottom']} style={[styles.barraAcciones, vidrio]}>
            {botonGuardar}
            <View style={styles.flex}>{botonAgregar}</View>
          </SafeAreaView>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.flex}>
      <Fondo tono="lavanda" />
      <ScrollView contentContainerStyle={styles.scrollWeb}>
        <Pressable onPress={volver} accessibilityRole="link" style={styles.migas}>
          <Text style={styles.enlace}>← Volver a Rutas</Text>
        </Pressable>
        <View style={styles.columnas}>
          <View style={styles.mapaWeb}>
            {eventos.length > 0 ? <MapaRuta paradas={eventos} tramos={tramos} style={StyleSheet.absoluteFill} ancho={760} alto={760} /> : null}
            <View style={styles.leyenda}>
              <View style={styles.chipLeyenda}>
                <Icono nombre="walk" tamano={13} color="#7A6874" />
                <Text style={styles.textoLeyenda}>A pie</Text>
              </View>
              <View style={[styles.chipLeyenda, styles.chipBus]}>
                <Icono nombre="bus" tamano={13} color="#1F4F73" />
                <Text style={[styles.textoLeyenda, styles.textoBus]}>Bus / metro</Text>
              </View>
            </View>
          </View>
          <View style={[styles.lateral, vidrio]}>
            {etiquetas}
            <Titulo texto={palabras.join(' ')} acento={ultima} color="lila" tamano={31} />
            {descripcion ? <Text style={styles.descripcionWeb}>{descripcion}</Text> : null}
            {datos}
            {eventos.length > 0 ? (
              <View style={styles.botonesWeb}>
                <View style={styles.fila}>
                  <View style={styles.flex}>{botonAgregar}</View>
                  {botonGuardar ? <View style={styles.flex}>{botonGuardar}</View> : null}
                </View>
                <AccionesMapa paradas={eventos} onError={setError} />
              </View>
            ) : null}
            {avisos}
            {paradas}
          </View>
        </View>
      </ScrollView>
      <CabeceraExplorador activa="rutas" />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  fila: { flexDirection: 'row', gap: 12 },
  scroll: { paddingBottom: 100 },
  zonaMapa: { height: 250 },
  barraMapa: { flexDirection: 'row', paddingHorizontal: 16, paddingTop: 18 },
  redondo: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  hoja: {
    marginTop: -36,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderTopWidth: 2,
    borderColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 22,
    gap: 18,
    backgroundColor: '#FDFAFF',
    boxShadow: '0px -10px 30px rgba(100, 70, 150, 0.12)',
  },
  filaHoja: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  filaEtiquetas: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 10 },
  motivo: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 9, borderRadius: 999, backgroundColor: '#F3ECFF', borderWidth: 1.5, borderColor: '#FFFFFF' },
  textoMotivo: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 15, color: '#4B2F86' },
  descripcion: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 17, color: '#7A6874' },
  descripcionWeb: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 22, color: '#7A6874' },
  datos: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 8 },
  dato: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  textoDato: { fontFamily: fonts.bold, fontSize: 11.5, color: '#7A6874' },
  nota: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 15, color: '#9A8893', textAlign: 'center' },
  aviso: { gap: 6 },
  exito: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 11, borderRadius: 22 },
  check: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFFFF' },
  textoExito: { flex: 1, fontFamily: fonts.extrabold, fontSize: 12.5, color: '#3A2E39' },
  barraAcciones: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 8, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14, borderTopLeftRadius: 26, borderTopRightRadius: 26, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  scrollWeb: { paddingHorizontal: 56, paddingTop: 116, paddingBottom: 40, gap: 14 },
  migas: { alignSelf: 'flex-start' },
  enlace: { fontFamily: fonts.extrabold, fontSize: 13, color: '#4E8A2A' },
  columnas: { flexDirection: 'row', gap: 26, alignItems: 'flex-start' },
  mapaWeb: { flex: 1, minHeight: 760, borderRadius: 28, overflow: 'hidden', borderWidth: 3, borderColor: '#FFFFFF', boxShadow: '0px 18px 40px rgba(110, 80, 160, 0.18)' },
  leyenda: { position: 'absolute', left: 16, bottom: 16, flexDirection: 'row', gap: 6 },
  chipLeyenda: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.85)', borderWidth: 1.5, borderColor: '#FFFFFF' },
  chipBus: { backgroundColor: '#E3F1FB' },
  textoLeyenda: { fontFamily: fonts.extrabold, fontSize: 11, color: '#7A6874' },
  textoBus: { color: '#1F4F73' },
  lateral: { width: 470, borderRadius: 28, paddingHorizontal: 28, paddingVertical: 30, gap: 24 },
  botonesWeb: { gap: 14 },
});
