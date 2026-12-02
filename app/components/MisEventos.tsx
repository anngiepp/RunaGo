import { useCallback, useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useEsMovil } from '@/hooks/useEsMovil';
import { fechaCorta, horaCorta, precioReferencial } from '@/lib/formato';
import { obtenerMembresia } from '@/services/membresia';
import { eliminarEvento, listarMisEventos } from '@/services/organizador';
import { fondoCss, fonts, vertical, vidrio } from '@/theme';
import type { EventoOrganizador, Membresia } from '@/types';
import { Alerta } from './Alerta';
import { AlertaLimite } from './AlertaLimite';
import { AvatarManzana } from './AvatarManzana';
import { Brillo } from './Brillo';
import { Button } from './Button';
import { Cargando } from './Cargando';
import { Icono } from './Icono';
import { Insignia } from './Insignia';
import { EtiquetaOrganizador, NavOrganizador, SalirDiscreto } from './NavOrganizador';
import { PortadaEvento } from './PortadaEvento';
import { Screen } from './Screen';
import { Segmentado } from './Segmentado';
import { Titulo } from './Titulo';
import { Aparecer } from './Animaciones';

type Filtro = 'todos' | 'publicados' | 'ocultos';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function reinicio() {
  const hoy = new Date();
  const proximo = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 1);
  return `Se reinicia el 1 de ${MESES[proximo.getMonth()]}`;
}

function Foto({ evento, tamano }: { evento: EventoOrganizador; tamano: number }) {
  const estilo = { width: tamano, height: tamano, borderRadius: tamano * 0.22 };
  return evento.imagenUrl ? (
    <Image source={{ uri: evento.imagenUrl }} style={[styles.foto, estilo]} />
  ) : (
    <PortadaEvento imagenUrl={null} categoria={evento.categoria.nombre} style={[styles.foto, estilo]} tamanoIcono={tamano * 0.36} />
  );
}

function Estado({ evento }: { evento: EventoOrganizador }) {
  return <Insignia texto={evento.estado === 'PUBLICADO' ? 'Publicado' : 'Oculto por administración'} />;
}

// Panel del organizador: su plan, sus eventos y las acciones para crearlos, editarlos o eliminarlos
export function MisEventos() {
  const esMovil = useEsMovil();
  const [eventos, setEventos] = useState<EventoOrganizador[]>([]);
  const [membresia, setMembresia] = useState<Membresia>();
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [porEliminar, setPorEliminar] = useState<EventoOrganizador>();
  const [eliminando, setEliminando] = useState(false);
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [busqueda, setBusqueda] = useState('');

  const cargar = useCallback(() => {
    Promise.all([listarMisEventos(), obtenerMembresia()])
      .then(([lista, datos]) => {
        setEventos(lista);
        setMembresia(datos);
        setError('');
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setCargando(false));
  }, []);

  // Se recarga al volver del formulario o de la membresía
  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar]),
  );

  async function confirmarEliminar() {
    if (!porEliminar) return;
    setEliminando(true);
    try {
      await eliminarEvento(porEliminar.id);
      setExito(`Eliminamos "${porEliminar.titulo}"`);
      setPorEliminar(undefined);
      cargar();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos eliminar el evento');
      setPorEliminar(undefined);
    } finally {
      setEliminando(false);
    }
  }

  const uso = membresia?.uso;
  const lleno = uso && uso.limite !== null && uso.usados >= uso.limite;
  const publicados = eventos.filter((e) => e.estado === 'PUBLICADO');
  const ocultos = eventos.filter((e) => e.estado === 'OCULTO');
  const proximos = eventos.filter((e) => new Date(e.fechaInicio) >= new Date());
  const texto = busqueda.trim().toLowerCase();
  const visibles = (filtro === 'publicados' ? publicados : filtro === 'ocultos' ? ocultos : eventos).filter(
    (e) => !texto || e.titulo.toLowerCase().includes(texto),
  );
  const opciones = [
    { valor: 'todos' as Filtro, etiqueta: `Todos · ${eventos.length}` },
    { valor: 'publicados' as Filtro, etiqueta: esMovil ? 'Publicados' : `Publicados · ${publicados.length}` },
    { valor: 'ocultos' as Filtro, etiqueta: esMovil ? 'Ocultos' : `Ocultos · ${ocultos.length}` },
  ];

  const tarjetaPlan = membresia ? (
    <View style={[styles.plan, vidrio, !esMovil && styles.planWeb]}>
      <View style={styles.filaPlan}>
        <View style={styles.flex}>
          <Text style={[styles.nombrePlan, !esMovil && styles.nombrePlanWeb]}>Plan {membresia.plan.nombre}</Text>
          <Text style={styles.detalle}>{membresia.uso.limite === null ? 'Sin límite de eventos' : reinicio()}</Text>
        </View>
        <Button
          titulo={membresia.plan.codigo === 'ORGANIZADOR_PRO' ? 'Ver plan' : 'Mejorar plan'}
          tamano="sm"
          iconoIzquierda="crown"
          onPress={() => router.push('/membresia')}
        />
      </View>
      {membresia.uso.limite !== null ? (
        <>
          <View style={styles.filaUso}>
            <Text style={styles.uso}>
              {membresia.uso.usados} de {membresia.uso.limite} este mes
            </Text>
            <Text style={styles.queda}>
              {membresia.uso.usados >= membresia.uso.limite ? 'llegaste al límite' : `te queda ${membresia.uso.limite - membresia.uso.usados}`}
            </Text>
          </View>
          <View style={styles.barra}>
            <View style={[styles.relleno, vertical('#5FA4DE', '#8FCBF0'), { width: `${Math.min(100, (membresia.uso.usados / membresia.uso.limite) * 100)}%` }]} />
          </View>
        </>
      ) : (
        <Text style={styles.uso}>{membresia.uso.usados} eventos este mes</Text>
      )}
    </View>
  ) : null;

  const acciones = (evento: EventoOrganizador) => (
    <View style={styles.acciones}>
      <Button titulo="Editar" variante="secundario" tamano="sm" iconoIzquierda="pen" onPress={() => router.push(`/organizador/${evento.id}`)} />
      <Button
        titulo="Eliminar"
        variante="peligro"
        tamano="sm"
        iconoIzquierda="trash"
        onPress={() => {
          setExito('');
          setPorEliminar(evento);
        }}
      />
    </View>
  );

  const vacio = (
    <View style={[styles.vacio, vidrio]}>
      <View style={[styles.tileVacio, vertical('#E6F3FC', '#8FC6EA')]}>
        <Brillo />
        <Icono nombre="cal" tamano={28} color="#1F4F73" />
      </View>
      <Text style={styles.tituloVacio}>{eventos.length === 0 ? 'Todavía no tienes eventos' : 'Nada por aquí'}</Text>
      <Text style={styles.textoVacio}>
        {eventos.length === 0 ? 'Crea el primero y aparecerá en Explorar, Buscar y el mapa.' : 'Prueba con otro filtro o búsqueda.'}
      </Text>
      {eventos.length === 0 ? <Button titulo="Crear evento" iconoIzquierda="plus" onPress={() => router.push('/organizador/nuevo')} /> : null}
    </View>
  );

  const lista = esMovil ? (
    <View style={styles.lista}>
      {visibles.map((evento, i) => (
        <Aparecer key={evento.id} visible retraso={Math.min(i, 10) * 60}>
        <View style={[styles.tarjeta, vidrio]}>
          <View style={styles.filaTarjeta}>
            <Foto evento={evento} tamano={68} />
            <View style={styles.flex}>
              <View style={styles.insignias}>
                <Insignia texto={evento.categoria.nombre} chica />
                <Estado evento={evento} />
              </View>
              <Text style={styles.tituloEvento} numberOfLines={1}>
                {evento.titulo}
              </Text>
              <Text style={styles.detalle}>
                {fechaCorta(evento.fechaInicio)} · {horaCorta(evento.fechaInicio)} · {evento.lugar.distrito}
              </Text>
              <Text style={styles.precio}>
                {precioReferencial(evento.precioReferencia)}
                {new Date(evento.fechaInicio) < new Date() ? ' · Ya pasó' : ''}
              </Text>
            </View>
          </View>
          {acciones(evento)}
        </View>
        </Aparecer>
      ))}
    </View>
  ) : (
    <View>
      <View style={styles.cabeceraTabla}>
        <Text style={[styles.columna, styles.colEvento]}>EVENTO</Text>
        <Text style={[styles.columna, styles.colEstado]}>ESTADO</Text>
        <Text style={[styles.columna, styles.colCuando]}>CUÁNDO</Text>
        <Text style={[styles.columna, styles.colAcciones]}>ACCIONES</Text>
      </View>
      <View style={styles.lista}>
        {visibles.map((evento, i) => {
          const paso = new Date(evento.fechaInicio) < new Date();
          return (
            <Aparecer key={evento.id} visible retraso={Math.min(i, 10) * 60}>
            <View style={[styles.fila, vidrio]}>
              <View style={[styles.colEvento, styles.filaTarjeta]}>
                <Foto evento={evento} tamano={70} />
                <View style={styles.flex}>
                  <Insignia texto={evento.categoria.nombre} chica />
                  <Text style={styles.tituloEvento} numberOfLines={1}>
                    {evento.titulo}
                  </Text>
                  <Text style={styles.detalle}>
                    {fechaCorta(evento.fechaInicio)} · {horaCorta(evento.fechaInicio)} · {evento.lugar.distrito}
                  </Text>
                </View>
              </View>
              <View style={styles.colEstado}>
                <Estado evento={evento} />
              </View>
              <View style={styles.colCuando}>
                <Text style={[styles.cuando, paso && styles.paso]}>{paso ? 'Ya pasó' : 'Próximo'}</Text>
                <Text style={styles.detalle}>{precioReferencial(evento.precioReferencia)}</Text>
              </View>
              <View style={styles.colAcciones}>{acciones(evento)}</View>
            </View>
            </Aparecer>
          );
        })}
      </View>
    </View>
  );

  return (
    <View style={styles.flex}>
      <Screen tono="azul" pestanas anchoMaximo={esMovil ? undefined : 1440} estiloContenido={esMovil ? styles.contenidoMovil : styles.contenidoWeb}>
        {esMovil ? (
          <View style={styles.cabeceraMovil}>
            <EtiquetaOrganizador />
            <View style={styles.accionesCabecera}>
              <SalirDiscreto />
              <AvatarManzana tamano={48} />
            </View>
          </View>
        ) : null}
        <View style={styles.filaTitulo}>
          <View style={styles.flex}>
            <Titulo texto="Tus" acento="eventos" color="cielo" tamano={esMovil ? 30 : 52} />
            {esMovil ? null : <Text style={styles.subtitulo}>Publica, edita y revisa el estado de tus planes.</Text>}
          </View>
          {esMovil ? null : <Button titulo="Crear evento" tamano="lg" iconoIzquierda="plus" onPress={() => router.push('/organizador/nuevo')} />}
        </View>

        {esMovil ? (
          tarjetaPlan
        ) : (
          <View style={styles.kpis}>
            {tarjetaPlan}
            {[
              { valor: eventos.length, texto: 'eventos creados' },
              { valor: publicados.length, texto: 'publicados' },
              { valor: proximos.length, texto: 'próximos' },
            ].map((k) => (
              <View key={k.texto} style={[styles.kpi, vidrio]}>
                <Text style={styles.valorKpi}>{cargando ? '–' : k.valor}</Text>
                <Text style={styles.textoKpi}>{k.texto}</Text>
              </View>
            ))}
          </View>
        )}

        {lleno ? (
          <AlertaLimite
            organizador
            mensaje={`Ya publicaste ${uso.usados} de ${uso.limite} eventos este mes con tu plan ${membresia?.plan.nombre}. Mejora tu plan para publicar más.`}
          />
        ) : null}
        {exito ? <Alerta mensaje={exito} tipo="exito" /> : null}

        <View style={styles.filaFiltros}>
          <Segmentado opciones={opciones} valor={filtro} onCambiar={setFiltro} style={esMovil ? styles.flex : styles.segmentoWeb} />
          {esMovil ? null : (
            <View style={[styles.buscador, vidrio]}>
              <Icono nombre="search" tamano={18} color="#E58A2B" />
              <TextInput
                value={busqueda}
                onChangeText={setBusqueda}
                placeholder="Buscar en tus eventos"
                placeholderTextColor="#9A8893"
                style={[styles.campoBuscar, { outlineStyle: 'none' } as object]}
              />
            </View>
          )}
        </View>

        {cargando ? (
          <View style={styles.estado}>
            <Cargando mensaje="Cargando tus eventos..." />
          </View>
        ) : error && eventos.length === 0 ? (
          <View style={styles.estado}>
            <Alerta mensaje={error} />
            <Button titulo="Reintentar" variante="secundario" iconoIzquierda="retry" onPress={cargar} />
          </View>
        ) : visibles.length === 0 ? (
          vacio
        ) : (
          <>
            {error ? <Alerta mensaje={error} /> : null}
            {lista}
          </>
        )}
      </Screen>
      <NavOrganizador activa="eventos" />

      <Modal visible={Boolean(porEliminar)} transparent animationType="fade" onRequestClose={() => setPorEliminar(undefined)}>
        <Pressable style={[styles.fondoModal, fondoCss('linear-gradient(180deg, rgba(120,135,160,0.55), rgba(150,160,140,0.55))')]} onPress={() => setPorEliminar(undefined)}>
          <Pressable style={[styles.modal, vidrio]} onPress={() => undefined}>
            <View style={[styles.tacho, vertical('#FDE2DF', '#E8928A')]}>
              <Brillo redondo />
              <Icono nombre="trash" tamano={40} color="#3A2E39" />
            </View>
            <Titulo texto="¿Eliminar este" acento="evento" despues="?" color="rojo" tamano={22} style={styles.centrado} />
            {porEliminar ? (
              <View style={styles.resumenModal}>
                <Foto evento={porEliminar} tamano={44} />
                <View style={styles.flex}>
                  <Text style={styles.tituloModal} numberOfLines={1}>
                    {porEliminar.titulo}
                  </Text>
                  <Text style={styles.detalle}>
                    {fechaCorta(porEliminar.fechaInicio)} · {porEliminar.lugar.distrito}
                  </Text>
                </View>
              </View>
            ) : null}
            <Text style={styles.textoModal}>
              Desaparecerá de Explorar, de los favoritos y de los planes de quienes lo agregaron. No se puede deshacer.
            </Text>
            <Button titulo="Sí, eliminar" variante="peligroFuerte" tamano="lg" iconoIzquierda="trash" cargando={eliminando} onPress={confirmarEliminar} />
            <Button titulo="Cancelar" variante="secundario" onPress={() => setPorEliminar(undefined)} />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  centrado: { textAlign: 'center' },
  contenidoMovil: { paddingHorizontal: 18, paddingTop: 18, gap: 14 },
  contenidoWeb: { paddingHorizontal: 56, paddingBottom: 40, gap: 22 },
  cabeceraMovil: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  accionesCabecera: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  filaTitulo: { flexDirection: 'row', alignItems: 'flex-end', gap: 16 },
  subtitulo: { fontFamily: fonts.semibold, fontSize: 15, color: '#7A6874', marginTop: 6 },
  plan: { borderRadius: 26, padding: 16, gap: 10 },
  planWeb: { flex: 1.4, borderRadius: 26, padding: 18 },
  filaPlan: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  nombrePlan: { fontFamily: fonts.extrabold, fontSize: 15, color: '#3A2E39' },
  nombrePlanWeb: { fontSize: 16 },
  detalle: { fontFamily: fonts.semibold, fontSize: 12, color: '#7A6874', marginTop: 2 },
  filaUso: { flexDirection: 'row', justifyContent: 'space-between' },
  uso: { fontFamily: fonts.extrabold, fontSize: 12.5, color: '#3A2E39' },
  queda: { fontFamily: fonts.extrabold, fontSize: 12.5, color: '#7A6874' },
  barra: { height: 8, borderRadius: 4, backgroundColor: 'rgba(230,238,245,0.9)', overflow: 'hidden' },
  relleno: { height: 8, borderRadius: 4 },
  kpis: { flexDirection: 'row', gap: 16 },
  kpi: { flex: 1, borderRadius: 26, padding: 18 },
  valorKpi: { fontFamily: fonts.extrabold, fontSize: 26, color: '#3A2E39' },
  textoKpi: { fontFamily: fonts.semibold, fontSize: 12.5, color: '#7A6874', marginTop: 4 },
  filaFiltros: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  segmentoWeb: { width: 470 },
  buscador: { flexDirection: 'row', alignItems: 'center', gap: 10, width: 310, paddingVertical: 11, paddingHorizontal: 18, borderRadius: 999 },
  campoBuscar: { flex: 1, minWidth: 0, fontFamily: fonts.semibold, fontSize: 13.5, color: '#3A2E39' },
  estado: { minHeight: 200, justifyContent: 'center', gap: 12 },
  vacio: { borderRadius: 26, padding: 26, alignItems: 'center', gap: 10 },
  tileVacio: { width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 2, borderColor: '#FFFFFF' },
  tituloVacio: { fontFamily: fonts.extrabold, fontSize: 16, color: '#3A2E39' },
  textoVacio: { fontFamily: fonts.semibold, fontSize: 13, color: '#7A6874', textAlign: 'center' },
  lista: { gap: 10 },
  tarjeta: { borderRadius: 26, padding: 14, gap: 10 },
  filaTarjeta: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  foto: { overflow: 'hidden' },
  insignias: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 4 },
  tituloEvento: { fontFamily: fonts.extrabold, fontSize: 15, color: '#3A2E39', marginTop: 3 },
  precio: { fontFamily: fonts.extrabold, fontSize: 12, color: '#3A2E39', marginTop: 4 },
  acciones: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  cabeceraTabla: { flexDirection: 'row', paddingHorizontal: 18, marginBottom: 8 },
  columna: { fontFamily: fonts.extrabold, fontSize: 11.5, letterSpacing: 1, color: '#9A8893' },
  colEvento: { flex: 3.6, paddingLeft: 0 },
  colEstado: { flex: 1.3, alignItems: 'flex-start' },
  colCuando: { flex: 1.1 },
  colAcciones: { flex: 1.3, textAlign: 'right' },
  fila: { flexDirection: 'row', alignItems: 'center', borderRadius: 22, paddingVertical: 14, paddingHorizontal: 18 },
  cuando: { fontFamily: fonts.extrabold, fontSize: 13, color: '#4E8A2A' },
  paso: { color: '#9A8893' },
  fondoModal: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backdropFilter: 'blur(6px)' } as object,
  modal: { width: '100%', maxWidth: 360, borderRadius: 32, padding: 22, gap: 12, alignItems: 'stretch' },
  tacho: { alignSelf: 'center', width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 3, borderColor: '#FFFFFF', boxShadow: '0px 10px 22px rgba(217,72,63,0.25)' },
  resumenModal: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.8)' },
  tituloModal: { fontFamily: fonts.extrabold, fontSize: 13.5, color: '#3A2E39' },
  textoModal: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 19, color: '#7A6874', textAlign: 'center' },
});
