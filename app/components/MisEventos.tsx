import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useEsMovil } from '@/hooks/useEsMovil';
import { fechaCorta, horaCorta, precioReferencial, primerNombre } from '@/lib/formato';
import { obtenerMembresia } from '@/services/membresia';
import { eliminarEvento, listarMisEventos } from '@/services/organizador';
import { colors, spacing, text } from '@/theme';
import type { EventoOrganizador, Membresia } from '@/types';
import { Alerta } from './Alerta';
import { AlertaLimite } from './AlertaLimite';
import { Button } from './Button';
import { Card } from './Card';
import { Cargando } from './Cargando';
import { Insignia } from './Insignia';
import { Logo } from './Logo';
import { Screen } from './Screen';
import { Titulo } from './Titulo';

const ANCHO_WEB = 880;

// Panel del organizador: su plan, sus eventos y las acciones para crearlos, editarlos o eliminarlos
export function MisEventos() {
  const { usuario, cerrarSesion } = useAuth();
  const esMovil = useEsMovil();
  const [eventos, setEventos] = useState<EventoOrganizador[]>([]);
  const [membresia, setMembresia] = useState<Membresia>();
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const [porEliminar, setPorEliminar] = useState<number>();
  const [eliminando, setEliminando] = useState(false);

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

  async function confirmarEliminar(evento: EventoOrganizador) {
    setEliminando(true);
    try {
      await eliminarEvento(evento.id);
      setExito(`Eliminamos "${evento.titulo}"`);
      setPorEliminar(undefined);
      cargar();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos eliminar el evento');
    } finally {
      setEliminando(false);
    }
  }

  const uso = membresia?.uso;
  const lleno = uso && uso.limite !== null && uso.usados >= uso.limite;

  return (
    <Screen anchoMaximo={esMovil ? undefined : ANCHO_WEB} bordes={['top', 'bottom']}>
      <View style={styles.cabecera}>
        <View style={styles.marca}>
          <Logo />
          <View style={styles.chipRol}>
            <Ionicons name="megaphone-outline" size={13} color="#3E5F86" />
            <Text style={styles.textoRol}>Organizador</Text>
          </View>
        </View>
        <Button titulo="Cerrar sesión" variante="texto" onPress={cerrarSesion} />
      </View>
      <View>
        <Titulo texto="Tus" acento="eventos" colorAcento="#3D8BD1" tamano="xl" />
        <Text style={[text.cuerpo, styles.suave]}>
          Hola, {primerNombre(usuario?.nombre ?? '')}. Publica y edita tus eventos.
        </Text>
      </View>

      {membresia ? (
        <Card style={styles.plan}>
          <View style={styles.filaPlan}>
            <View style={styles.textoPlan}>
              <Text style={text.subtitulo}>Plan {membresia.plan.nombre}</Text>
              <Text style={text.cuerpoSm}>
                {membresia.uso.limite === null
                  ? `${membresia.uso.usados} eventos publicados este mes · sin límite`
                  : `${membresia.uso.usados} de ${membresia.uso.limite} eventos publicados este mes`}
              </Text>
            </View>
            <Button
              titulo="Membresía"
              variante="primario"
              iconoIzquierda="ribbon-outline"
              onPress={() => router.push('/membresia')}
            />
          </View>
          {membresia.uso.limite !== null ? (
            <View style={styles.barra}>
              <View
                style={[
                  styles.relleno,
                  {
                    width: `${Math.min(100, (membresia.uso.usados / membresia.uso.limite) * 100)}%`,
                  },
                ]}
              />
            </View>
          ) : null}
        </Card>
      ) : null}

      <View style={styles.encabezado}>
        <Text style={text.tituloMd}>Mis eventos</Text>
        <Button
          titulo="Crear evento"
          iconoDerecha="add"
          onPress={() => router.push('/organizador/nuevo')}
        />
      </View>

      {lleno ? (
        <AlertaLimite
          mensaje={`Ya publicaste ${uso.usados} de ${uso.limite} eventos este mes con tu plan ${membresia?.plan.nombre}. Mejora tu plan para publicar más.`}
        />
      ) : null}
      {exito ? <Alerta mensaje={exito} tipo="exito" /> : null}

      {cargando ? (
        <View style={styles.estado}>
          <Cargando mensaje="Cargando tus eventos..." />
        </View>
      ) : error && eventos.length === 0 ? (
        <View style={styles.estado}>
          <Alerta mensaje={error} />
          <Button titulo="Reintentar" variante="contorno" onPress={cargar} />
        </View>
      ) : eventos.length === 0 ? (
        <View style={[styles.estado, styles.vacio]}>
          <Ionicons name="calendar-outline" size={40} color={colors.primario} />
          <Text style={text.subtitulo}>Todavía no tienes eventos</Text>
          <Text style={[text.cuerpo, styles.centro]}>
            Crea el primero y aparecerá en Explorar, Buscar y el mapa.
          </Text>
        </View>
      ) : (
        <View style={styles.lista}>
          {error ? <Alerta mensaje={error} /> : null}
          {eventos.map((evento) => (
            <Card key={evento.id} style={styles.evento}>
              <View style={styles.filaInsignias}>
                <Insignia texto={evento.categoria.nombre} />
                <Insignia
                  texto={evento.estado === 'PUBLICADO' ? 'Publicado' : 'Oculto por administración'}
                />
                {new Date(evento.fechaInicio) < new Date() ? <Insignia texto="Ya pasó" /> : null}
              </View>
              <Text style={text.subtitulo}>{evento.titulo}</Text>
              <Text style={text.cuerpoSm}>
                {fechaCorta(evento.fechaInicio)} · {horaCorta(evento.fechaInicio)} ·{' '}
                {evento.lugar.distrito} · {precioReferencial(evento.precioReferencia)}
              </Text>
              {porEliminar === evento.id ? (
                <View style={styles.confirmar}>
                  <Text style={text.cuerpo}>
                    ¿Eliminar este evento? También sale de los planes y rutas donde estaba.
                  </Text>
                  <View style={styles.acciones}>
                    <Button
                      titulo="Cancelar"
                      variante="contorno"
                      onPress={() => setPorEliminar(undefined)}
                    />
                    <Button
                      titulo="Sí, eliminar"
                      variante="peligro"
                      cargando={eliminando}
                      onPress={() => confirmarEliminar(evento)}
                    />
                  </View>
                </View>
              ) : (
                <View style={styles.acciones}>
                  <Button
                    titulo="Editar"
                    variante="contorno"
                    onPress={() => router.push(`/organizador/${evento.id}`)}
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
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  plan: {
    padding: spacing.md + 2,
    gap: spacing.md,
  },
  marca: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  chipRol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: spacing.sm + 2,
    borderRadius: 999,
    backgroundColor: '#DCE6F2',
  },
  textoRol: {
    fontFamily: 'Nunito_800ExtraBold',
    fontSize: 12,
    color: '#3E5F86',
  },
  suave: {
    color: colors.textoMedio,
    marginTop: 4,
  },
  barra: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E7EEF5',
    overflow: 'hidden',
  },
  relleno: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#5FA4DE',
  },
  filaPlan: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  textoPlan: {
    gap: spacing.xs,
    flexShrink: 1,
  },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  estado: {
    minHeight: 200,
    justifyContent: 'center',
    gap: spacing.md,
  },
  vacio: {
    alignItems: 'center',
  },
  centro: {
    textAlign: 'center',
    color: colors.textoSuave,
  },
  lista: {
    gap: spacing.md,
  },
  evento: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  filaInsignias: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  confirmar: {
    gap: spacing.sm,
  },
  acciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
