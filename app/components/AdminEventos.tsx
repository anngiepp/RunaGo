import { useEffect, useState } from 'react';
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRetrasado } from '@/hooks/useRetrasado';
import { fechaCorta } from '@/lib/formato';
import { cambiarEstadoEvento, eliminarEventoAdmin, listarEventosAdmin } from '@/services/admin';
import { fondoCss, fonts, vertical, vidrio } from '@/theme';
import type { EventoAdmin } from '@/types';
import { BuscadorAdmin, CabeceraTabla, EncabezadoAdmin, Paginacion, POR_PAGINA, estilosTabla } from './AdminComun';
import { Alerta } from './Alerta';
import { Brillo } from './Brillo';
import { Button } from './Button';
import { Cargando } from './Cargando';
import { Icono } from './Icono';
import { Insignia } from './Insignia';
import { PortadaEvento } from './PortadaEvento';
import { Segmentado } from './Segmentado';
import { Titulo } from './Titulo';
import { Aparecer } from './Animaciones';

type Filtro = 'todos' | 'visibles' | 'ocultos';

const columnas = [
  { texto: 'EVENTO', flex: 3 },
  { texto: 'ORGANIZADOR', flex: 1.7 },
  { texto: 'FECHA', flex: 1.6 },
  { texto: 'ESTADO', flex: 1.9 },
  { texto: 'ACCIONES', flex: 2, derecha: true },
];

export function AdminEventos() {
  const [texto, setTexto] = useState('');
  const [eventos, setEventos] = useState<EventoAdmin[]>();
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [ocupado, setOcupado] = useState<number>();
  const [porEliminar, setPorEliminar] = useState<EventoAdmin>();
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [pagina, setPagina] = useState(1);
  const [intento, setIntento] = useState(0);
  const textoBuscado = useRetrasado(texto.trim());

  useEffect(() => {
    let vigente = true;
    listarEventosAdmin(textoBuscado)
      .then((lista) => {
        if (!vigente) return;
        setEventos(lista);
        setError('');
        setPagina(1);
      })
      .catch((e: Error) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [textoBuscado, intento]);

  async function alternar(evento: EventoAdmin) {
    const estado = evento.estado === 'PUBLICADO' ? 'OCULTO' : 'PUBLICADO';
    setOcupado(evento.id);
    setError('');
    setExito('');
    try {
      await cambiarEstadoEvento(evento.id, estado);
      setEventos((lista) =>
        lista?.map((item) => (item.id === evento.id ? { ...item, estado } : item)),
      );
      setExito(
        estado === 'OCULTO'
          ? `"${evento.titulo}" ya no se muestra a los exploradores`
          : `"${evento.titulo}" vuelve a estar visible`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos cambiar el evento');
    } finally {
      setOcupado(undefined);
    }
  }

  async function eliminar(evento: EventoAdmin) {
    setOcupado(evento.id);
    setError('');
    try {
      await eliminarEventoAdmin(evento.id);
      setEventos((lista) => lista?.filter((item) => item.id !== evento.id));
      setExito(`Eliminamos "${evento.titulo}"`);
      setPorEliminar(undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos eliminar el evento');
    } finally {
      setOcupado(undefined);
    }
  }

  const todos = eventos ?? [];
  const ocultos = todos.filter((e) => e.estado === 'OCULTO').length;
  const lista = todos.filter((e) => (filtro === 'visibles' ? e.estado === 'PUBLICADO' : filtro === 'ocultos' ? e.estado === 'OCULTO' : true));
  const visibles = lista.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);

  return (
    <>
      <EncabezadoAdmin
        texto="Revisa los"
        acento="eventos"
        detalle={eventos ? `${todos.length} eventos · ${todos.length - ocultos} visibles · ${ocultos} ocultos por administración` : undefined}
      />
      <View style={styles.filaFiltros}>
        <Segmentado
          opciones={[
            { valor: 'todos' as Filtro, etiqueta: `Todos · ${todos.length}` },
            { valor: 'visibles' as Filtro, etiqueta: 'Visibles' },
            { valor: 'ocultos' as Filtro, etiqueta: `Ocultos · ${ocultos}` },
          ]}
          valor={filtro}
          onCambiar={(v) => {
            setFiltro(v);
            setPagina(1);
          }}
          style={styles.segmento}
        />
        <BuscadorAdmin valor={texto} onCambiar={setTexto} placeholder="Buscar evento u organizador" />
      </View>
      {exito ? <Alerta mensaje={exito} tipo="exito" /> : null}
      {error ? <Alerta mensaje={error} /> : null}
      <View style={[estilosTabla.tabla, vidrio]}>
        <CabeceraTabla columnas={columnas} />
        {!eventos ? (
          error ? (
            <Button titulo="Reintentar" variante="secundario" iconoIzquierda="retry" onPress={() => setIntento((n) => n + 1)} />
          ) : (
            <Cargando mensaje="Cargando eventos..." />
          )
        ) : visibles.length === 0 ? (
          <Text style={[estilosTabla.celdaSuave, styles.vacio]}>No hay eventos con esos filtros.</Text>
        ) : (
          visibles.map((evento, i) => {
            const visible = evento.estado === 'PUBLICADO';
            return (
              <Aparecer key={evento.id} visible retraso={Math.min(i, 12) * 40}>
              <View style={estilosTabla.fila}>
                <View style={styles.colEvento}>
                  {evento.imagenUrl ? (
                    <Image source={{ uri: evento.imagenUrl }} style={styles.foto} />
                  ) : (
                    <PortadaEvento imagenUrl={null} categoria={evento.categoria.nombre} style={styles.foto} tamanoIcono={20} />
                  )}
                  <View style={styles.flex}>
                    <View style={styles.alInicio}>
                      <Insignia texto={evento.categoria.nombre} chica />
                    </View>
                    <Text style={[estilosTabla.principal, styles.titulo]} numberOfLines={2}>
                      {evento.titulo}
                    </Text>
                  </View>
                </View>
                <Text style={[estilosTabla.celda, { flex: 1.7 }]} numberOfLines={2}>
                  {evento.organizador.nombre}
                </Text>
                <Text style={[estilosTabla.celdaSuave, { flex: 1.6 }]}>
                  {fechaCorta(evento.fechaInicio)} · {evento.lugar.distrito}
                </Text>
                <View style={[{ flex: 1.9 }, styles.alInicio]}>
                  <Insignia texto={visible ? 'Visible' : 'Oculto por administración'} />
                </View>
                <View style={styles.acciones}>
                  <Button
                    titulo={visible ? 'Ocultar' : 'Mostrar'}
                    variante={visible ? 'secundario' : 'primario'}
                    tamano="sm"
                    iconoIzquierda={visible ? 'eyeoff' : 'eye'}
                    cargando={ocupado === evento.id && !porEliminar}
                    onPress={() => alternar(evento)}
                  />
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
              </View>
              </Aparecer>
            );
          })
        )}
        {eventos && lista.length > 0 ? <Paginacion total={lista.length} pagina={pagina} onCambiar={setPagina} /> : null}
      </View>

      <Modal visible={Boolean(porEliminar)} transparent animationType="fade" onRequestClose={() => setPorEliminar(undefined)}>
        <Pressable style={[styles.fondoModal, fondoCss('linear-gradient(180deg, rgba(120,135,160,0.55), rgba(150,160,140,0.55))')]} onPress={() => setPorEliminar(undefined)}>
          <Pressable style={[styles.modal, vidrio]} onPress={() => undefined}>
            <View style={[styles.tacho, vertical('#FDE2DF', '#E8928A')]}>
              <Brillo redondo />
              <Icono nombre="trash" tamano={36} color="#3A2E39" />
            </View>
            <Titulo texto="¿Eliminar este" acento="evento" despues="?" color="rojo" tamano={22} style={styles.centrado} />
            {porEliminar ? (
              <Text style={styles.textoModal}>
                «{porEliminar.titulo}» de {porEliminar.organizador.nombre} desaparecerá de Explorar, de los favoritos y de los planes. No se puede deshacer.
              </Text>
            ) : null}
            <Button
              titulo="Sí, eliminar"
              variante="peligroFuerte"
              tamano="lg"
              iconoIzquierda="trash"
              cargando={Boolean(porEliminar) && ocupado === porEliminar?.id}
              onPress={() => porEliminar && eliminar(porEliminar)}
            />
            <Button titulo="Cancelar" variante="secundario" onPress={() => setPorEliminar(undefined)} />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  alInicio: { alignItems: 'flex-start' },
  centrado: { textAlign: 'center' },
  filaFiltros: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  segmento: { width: 440 },
  colEvento: { flex: 3, flexDirection: 'row', alignItems: 'center', gap: 12 },
  foto: { width: 56, height: 46, borderRadius: 12, overflow: 'hidden' },
  titulo: { marginTop: 4 },
  acciones: { flex: 2, flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  vacio: { padding: 20, textAlign: 'center' },
  fondoModal: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backdropFilter: 'blur(6px)' } as object,
  modal: { width: '100%', maxWidth: 380, borderRadius: 32, padding: 24, gap: 12 },
  tacho: { alignSelf: 'center', width: 78, height: 78, borderRadius: 39, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 3, borderColor: '#FFFFFF' },
  textoModal: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 19, color: '#7A6874', textAlign: 'center' },
});
