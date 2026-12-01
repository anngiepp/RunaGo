import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import {
  Alerta,
  BotonFavorito,
  Button,
  Card,
  Chip,
  Input,
  Insignia,
  PortadaEvento,
  Screen,
} from '@/components';
import { useAuth } from '@/context/AuthContext';
import { useFavoritos } from '@/context/FavoritosContext';
import { useEsMovil } from '@/hooks/useEsMovil';
import { fechaCorta, iniciales, nombreRol } from '@/lib/formato';
import { iconoDeInteres } from '@/lib/iconos';
import { listarFavoritos } from '@/services/favoritos';
import { guardarIntereses, listarIntereses } from '@/services/intereses';
import { actualizarNombre } from '@/services/perfil';
import { colors, fonts, radius, shadows, spacing, text } from '@/theme';
import type { Categoria, EventoFavorito, Usuario } from '@/types';

const MINIMO_INTERESES = 3;
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function desde(fechaIso: string) {
  const fecha = new Date(fechaIso);
  return `${MESES[fecha.getMonth()]} ${fecha.getFullYear()}`;
}

function Carnet({ usuario }: { usuario: Usuario }) {
  const esMovil = useEsMovil();
  return (
    <View style={[styles.carnet, esMovil ? shadows.suave : shadows.dura]}>
      <Text style={styles.etiquetaCarnet}>Carnet RunaGo</Text>
      <View style={styles.filaCarnet}>
        <View style={styles.avatar}>
          <Text style={styles.iniciales}>{iniciales(usuario.nombre)}</Text>
        </View>
        <View style={styles.datosCarnet}>
          <Text style={styles.nombre}>{usuario.nombre}</Text>
          <Insignia texto={nombreRol(usuario.rol)} />
          <Text style={text.cuerpoSm}>{usuario.correo}</Text>
        </View>
      </View>
      <View style={styles.separador} />
      <Text style={styles.pieCarnet}>
        N.º {String(usuario.id).padStart(4, '0')} · Desde {desde(usuario.creadoEn)}
      </Text>
    </View>
  );
}

function EditarNombre({ usuario, onListo }: { usuario: Usuario; onListo: () => void }) {
  const { actualizarUsuario } = useAuth();
  const [nombre, setNombre] = useState(usuario.nombre);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  async function guardar() {
    const limpio = nombre.trim();
    if (limpio.length < 2) {
      setError('El nombre debe tener al menos 2 caracteres');
      return;
    }
    setGuardando(true);
    setError('');
    try {
      actualizarUsuario(await actualizarNombre(limpio));
      onListo();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos guardar tu nombre');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Card>
      <Input
        etiqueta="Nombre"
        value={nombre}
        onChangeText={setNombre}
        maxLength={80}
        autoFocus
        error={error}
        onSubmitEditing={guardar}
      />
      <View style={styles.botones}>
        <Button titulo="Cancelar" variante="contorno" onPress={onListo} style={styles.boton} />
        <Button titulo="Guardar" onPress={guardar} cargando={guardando} style={styles.boton} />
      </View>
    </Card>
  );
}

function EditarIntereses({ usuario, onListo }: { usuario: Usuario; onListo: () => void }) {
  const { actualizarUsuario } = useAuth();
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [elegidos, setElegidos] = useState(usuario.intereses.map((interes) => interes.id));
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    listarIntereses()
      .then(setCategorias)
      .catch((e: Error) => setError(e.message))
      .finally(() => setCargando(false));
  }, []);

  function alternar(id: number) {
    setElegidos((actuales) =>
      actuales.includes(id) ? actuales.filter((elegido) => elegido !== id) : [...actuales, id],
    );
  }

  async function guardar() {
    setGuardando(true);
    setError('');
    try {
      actualizarUsuario(await guardarIntereses(elegidos));
      onListo();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos guardar tus intereses');
    } finally {
      setGuardando(false);
    }
  }

  const faltan = MINIMO_INTERESES - elegidos.length;

  return (
    <Card>
      <Text style={text.cuerpoSm}>
        {faltan > 0
          ? `Elige al menos ${MINIMO_INTERESES} · te ${faltan === 1 ? 'falta 1' : `faltan ${faltan}`}`
          : `${elegidos.length} elegidos`}
      </Text>
      {cargando ? (
        <Text style={text.cuerpoSm}>Cargando intereses...</Text>
      ) : (
        <View style={styles.chips}>
          {categorias.map((categoria) => (
            <Chip
              key={categoria.id}
              etiqueta={categoria.nombre}
              icono={iconoDeInteres(categoria.nombre)}
              seleccionado={elegidos.includes(categoria.id)}
              onPress={() => alternar(categoria.id)}
            />
          ))}
        </View>
      )}
      {error ? <Alerta mensaje={error} /> : null}
      <View style={styles.botones}>
        <Button titulo="Cancelar" variante="contorno" onPress={onListo} style={styles.boton} />
        <Button
          titulo="Guardar"
          onPress={guardar}
          cargando={guardando}
          deshabilitado={faltan > 0 || cargando}
          style={styles.boton}
        />
      </View>
    </Card>
  );
}

function FilaFavorito({ evento }: { evento: EventoFavorito }) {
  return (
    <View style={styles.favorito}>
      <Pressable
        onPress={() => router.push(`/evento/${evento.id}`)}
        accessibilityRole="button"
        accessibilityLabel={`Ver ${evento.titulo}`}
        style={({ pressed }) => [styles.enlaceFavorito, pressed && styles.presionado]}
      >
        <PortadaEvento
          imagenUrl={evento.imagenUrl}
          categoria={evento.categoria.nombre}
          style={styles.miniatura}
        />
        <View style={styles.textoFavorito}>
          <Insignia texto={evento.categoria.nombre} />
          <Text style={styles.tituloFavorito} numberOfLines={2}>
            {evento.titulo}
          </Text>
          <Text style={text.cuerpoSm}>
            {fechaCorta(evento.fechaInicio)} · {evento.lugar.distrito}
          </Text>
        </View>
      </Pressable>
      <BotonFavorito eventoId={evento.id} />
    </View>
  );
}

export default function PerfilScreen() {
  const esMovilPantalla = useEsMovil();
  const { usuario, cerrarSesion } = useAuth();
  const { esFavorito, totalFavoritos } = useFavoritos();
  const [editando, setEditando] = useState<'nombre' | 'intereses'>();
  const [aviso, setAviso] = useState('');
  const [favoritos, setFavoritos] = useState<EventoFavorito[]>([]);
  const [errorFavoritos, setErrorFavoritos] = useState('');

  useFocusEffect(
    useCallback(() => {
      listarFavoritos()
        .then((lista) => {
          setFavoritos(lista);
          setErrorFavoritos('');
        })
        .catch((e: Error) => setErrorFavoritos(e.message));
    }, []),
  );

  if (!usuario) return null;

  function terminar(mensaje: string) {
    setEditando(undefined);
    setAviso(mensaje);
  }

  const visibles = favoritos.filter((evento) => esFavorito(evento.id)).slice(0, 3);

  return (
    <Screen anchoMaximo={esMovilPantalla ? undefined : 960}>
      <Text style={text.tituloXl}>
        Mi <Text style={text.acento}>perfil</Text>
      </Text>

      <Carnet usuario={usuario} />
      {aviso ? <Alerta mensaje={aviso} tipo="exito" /> : null}

      {editando === 'nombre' ? (
        <EditarNombre usuario={usuario} onListo={() => terminar('Guardamos tu nombre')} />
      ) : (
        <Button
          titulo="Editar datos"
          variante="contorno"
          iconoDerecha="create-outline"
          onPress={() => {
            setAviso('');
            setEditando('nombre');
          }}
        />
      )}

      <View style={styles.seccion}>
        <View style={styles.encabezado}>
          <Text style={text.tituloMd}>Mis intereses</Text>
          {editando !== 'intereses' ? (
            <Pressable
              onPress={() => {
                setAviso('');
                setEditando('intereses');
              }}
              accessibilityRole="button"
              style={styles.enlace}
            >
              <Text style={styles.textoEnlace}>Editar</Text>
              <Ionicons name="chevron-forward" size={16} color={colors.primario} />
            </Pressable>
          ) : null}
        </View>
        {editando === 'intereses' ? (
          <EditarIntereses usuario={usuario} onListo={() => terminar('Guardamos tus intereses')} />
        ) : (
          <View style={styles.chips}>
            {usuario.intereses.map((interes) => (
              <Chip
                key={interes.id}
                etiqueta={interes.nombre}
                icono={iconoDeInteres(interes.nombre)}
                seleccionado
              />
            ))}
          </View>
        )}
      </View>

      <View style={styles.seccion}>
        <View style={styles.encabezado}>
          <Text style={text.tituloMd}>Mis favoritos</Text>
          {totalFavoritos > 0 ? (
            <Pressable
              onPress={() => router.push('/favoritos')}
              accessibilityRole="link"
              style={styles.enlace}
            >
              <Text style={styles.textoEnlace}>Ver todos ({totalFavoritos})</Text>
              <Ionicons name="arrow-forward" size={16} color={colors.primario} />
            </Pressable>
          ) : null}
        </View>
        {errorFavoritos ? <Alerta mensaje={errorFavoritos} /> : null}
        {visibles.length > 0 ? (
          visibles.map((evento) => <FilaFavorito key={evento.id} evento={evento} />)
        ) : !errorFavoritos ? (
          <View style={styles.sinFavoritos}>
            <Text style={text.cuerpo}>Todavía no guardas eventos.</Text>
            <Button
              titulo="Explorar eventos"
              variante="texto"
              onPress={() => router.navigate('/')}
            />
          </View>
        ) : null}
      </View>

      <Card fondo="crema" style={styles.membresia}>
        <View style={styles.filaMembresia}>
          <View style={styles.textoMembresia}>
            <Text style={text.subtitulo}>Membresía</Text>
            <Text style={text.cuerpoSm}>
              Mira tu plan y pásate a Premium para tener eventos sin límite en Mi plan.
            </Text>
          </View>
          <Button
            titulo="Ver planes"
            variante="contorno"
            onPress={() => router.push('/membresia')}
          />
        </View>
      </Card>

      <Button
        titulo="Cerrar sesión"
        variante="contorno"
        iconoDerecha="log-out-outline"
        onPress={cerrarSesion}
      />

      {/* TEMPORAL: acceso a la vitrina de componentes. Quitar antes de producción */}
      <Card fondo="crema">
        <Text style={text.etiqueta}>Solo para desarrollo</Text>
        <Text style={text.cuerpoSm}>Revisa cómo se ven los componentes y las tipografías.</Text>
        <Button
          titulo="Ver componentes (temporal)"
          variante="texto"
          onPress={() => router.push('/componentes')}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  membresia: {
    padding: spacing.md,
  },
  filaMembresia: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  textoMembresia: {
    flex: 1,
    minWidth: 200,
    gap: spacing.xs,
  },
  carnet: {
    padding: spacing.md,
    gap: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.crema,
  },
  etiquetaCarnet: {
    ...text.etiqueta,
    fontSize: 11,
    color: colors.textoMedio,
  },
  filaCarnet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primario,
  },
  iniciales: {
    fontFamily: fonts.bold,
    fontSize: 22,
    color: colors.sobrePrimario,
  },
  datosCarnet: {
    flex: 1,
    gap: spacing.xs,
  },
  nombre: {
    fontFamily: fonts.bold,
    fontSize: 20,
    lineHeight: 26,
    color: colors.texto,
  },
  separador: {
    height: 1,
    backgroundColor: colors.borde,
  },
  pieCarnet: {
    ...text.cuerpoSm,
    color: colors.textoMedio,
  },
  seccion: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  enlace: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  textoEnlace: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.primario,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  botones: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  boton: {
    flex: 1,
  },
  favorito: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  enlaceFavorito: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  presionado: {
    opacity: 0.85,
  },
  miniatura: {
    width: 72,
    height: 72,
    borderRadius: radius.md,
  },
  textoFavorito: {
    flex: 1,
    gap: spacing.xs,
  },
  tituloFavorito: {
    fontFamily: fonts.bold,
    fontSize: 15,
    lineHeight: 20,
    color: colors.texto,
  },
  sinFavoritos: {
    alignItems: 'flex-start',
  },
});
