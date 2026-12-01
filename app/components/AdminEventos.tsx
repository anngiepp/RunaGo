import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRetrasado } from '@/hooks/useRetrasado';
import { fechaCorta, horaCorta } from '@/lib/formato';
import { cambiarEstadoEvento, eliminarEventoAdmin, listarEventosAdmin } from '@/services/admin';
import { colors, spacing, text } from '@/theme';
import type { EventoAdmin } from '@/types';
import { Alerta } from './Alerta';
import { Button } from './Button';
import { Card } from './Card';
import { Cargando } from './Cargando';
import { Input } from './Input';
import { Insignia } from './Insignia';

export function AdminEventos() {
  const [texto, setTexto] = useState('');
  const [eventos, setEventos] = useState<EventoAdmin[]>();
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [ocupado, setOcupado] = useState<number>();
  const [porEliminar, setPorEliminar] = useState<number>();
  const [intento, setIntento] = useState(0);
  const textoBuscado = useRetrasado(texto.trim());

  useEffect(() => {
    let vigente = true;
    listarEventosAdmin(textoBuscado)
      .then((lista) => {
        if (!vigente) return;
        setEventos(lista);
        setError('');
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

  return (
    <View style={styles.contenedor}>
      <Input
        etiqueta="Buscar eventos"
        icono="search-outline"
        placeholder="Título u organizador"
        value={texto}
        onChangeText={setTexto}
      />
      {exito ? <Alerta mensaje={exito} tipo="exito" /> : null}
      {error ? (
        <View style={styles.estado}>
          <Alerta mensaje={error} />
          {!eventos ? (
            <Button
              titulo="Reintentar"
              variante="contorno"
              onPress={() => setIntento((numero) => numero + 1)}
            />
          ) : null}
        </View>
      ) : null}
      {!eventos ? (
        error ? null : (
          <Cargando mensaje="Cargando eventos..." />
        )
      ) : eventos.length === 0 ? (
        <Text style={[text.cuerpo, styles.vacio]}>No hay eventos con esa búsqueda.</Text>
      ) : (
        <>
          <Text style={text.cuerpoSm}>
            {eventos.length} {eventos.length === 1 ? 'evento' : 'eventos'}
          </Text>
          {eventos.map((evento) => (
            <Card key={evento.id} style={styles.evento}>
              <View style={styles.chips}>
                <Insignia texto={evento.categoria.nombre} />
                <Insignia texto={evento.estado === 'PUBLICADO' ? 'Publicado' : 'Oculto'} />
                {new Date(evento.fechaInicio) < new Date() ? <Insignia texto="Ya pasó" /> : null}
              </View>
              <Text style={text.subtitulo}>{evento.titulo}</Text>
              <Text style={text.cuerpoSm}>
                {evento.organizador.nombre} · {fechaCorta(evento.fechaInicio)} ·{' '}
                {horaCorta(evento.fechaInicio)} · {evento.lugar.distrito}
              </Text>
              {porEliminar === evento.id ? (
                <View style={styles.estado}>
                  <Text style={text.cuerpo}>
                    ¿Eliminar este evento? Se borra para siempre, también de planes y rutas.
                  </Text>
                  <View style={styles.chips}>
                    <Button
                      titulo="Cancelar"
                      variante="contorno"
                      onPress={() => setPorEliminar(undefined)}
                    />
                    <Button
                      titulo="Sí, eliminar"
                      variante="peligro"
                      cargando={ocupado === evento.id}
                      onPress={() => eliminar(evento)}
                    />
                  </View>
                </View>
              ) : (
                <View style={styles.chips}>
                  <Button
                    titulo={evento.estado === 'PUBLICADO' ? 'Ocultar' : 'Mostrar'}
                    variante="contorno"
                    cargando={ocupado === evento.id}
                    onPress={() => alternar(evento)}
                  />
                  <Button
                    titulo="Eliminar"
                    variante="peligro"
                    onPress={() => {
                      setExito('');
                      setPorEliminar(evento.id);
                    }}
                  />
                </View>
              )}
            </Card>
          ))}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    gap: spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  estado: {
    gap: spacing.sm,
  },
  vacio: {
    color: colors.textoSuave,
  },
  evento: {
    padding: spacing.md,
    gap: spacing.sm,
  },
});
