import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import {
  Alerta,
  AvatarManzana,
  Brillo,
  Button,
  Chip,
  Icono,
  Input,
  Insignia,
  MosaicoCategoria,
  Screen,
  Titulo,
  TituloSeccion,
} from '@/components';
import { useAuth } from '@/context/AuthContext';
import { useFavoritos } from '@/context/FavoritosContext';
import { useEsMovil } from '@/hooks/useEsMovil';
import { nombreRol, primerNombre } from '@/lib/formato';
import { guardarIntereses, listarIntereses } from '@/services/intereses';
import { obtenerMembresia } from '@/services/membresia';
import { actualizarNombre } from '@/services/perfil';
import { listarGuardadas } from '@/services/rutas';
import { fonts, vertical, vidrio, type NombreIcono } from '@/theme';
import type { Categoria, Membresia } from '@/types';
import { Aparecer } from '@/components/Animaciones';

const MINIMO_INTERESES = 3;

function Contador({ valor, texto }: { valor: number; texto: string }) {
  return (
    <View style={styles.contador}>
      <Text style={styles.valorContador}>{valor}</Text>
      <Text style={styles.textoContador}>{texto}</Text>
    </View>
  );
}

function FilaMenu({
  icono,
  texto,
  degradado,
  onPress,
  derecha,
  rojo = false,
  activa = false,
}: {
  icono: NombreIcono;
  texto: string;
  degradado: [string, string];
  onPress: () => void;
  derecha?: React.ReactNode;
  rojo?: boolean;
  activa?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={[styles.filaMenu, activa && [vertical('#E9FAF6', '#C9EFE8'), styles.filaActiva]]}
    >
      <View style={[styles.cuadroMenu, vertical(degradado[0], degradado[1])]}>
        <Brillo />
        <Icono nombre={icono} tamano={16} color="#3A2E39" />
      </View>
      <Text style={[styles.textoMenu, rojo && styles.textoRojo]}>{texto}</Text>
      <View style={styles.derechaMenu}>{derecha}</View>
    </Pressable>
  );
}

export default function PerfilScreen() {
  const esMovil = useEsMovil();
  const { usuario, cerrarSesion, actualizarUsuario } = useAuth();
  const { totalFavoritos, totalEnPlan } = useFavoritos();
  const [nombre, setNombre] = useState(usuario?.nombre ?? '');
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [elegidos, setElegidos] = useState(usuario?.intereses.map((i) => i.id) ?? []);
  const [editandoIntereses, setEditandoIntereses] = useState(false);
  const [rutasGuardadas, setRutasGuardadas] = useState(0);
  const [membresia, setMembresia] = useState<Membresia>();
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    listarIntereses()
      .then(setCategorias)
      .catch(() => setCategorias([]));
  }, []);

  useFocusEffect(
    useCallback(() => {
      listarGuardadas()
        .then((l) => setRutasGuardadas(l.length))
        .catch(() => undefined);
      obtenerMembresia()
        .then(setMembresia)
        .catch(() => undefined);
    }, []),
  );

  // El aviso de "guardamos" se va solo después de unos segundos
  useEffect(() => {
    if (!aviso) return;
    const temporizador = setTimeout(() => setAviso(''), 3500);
    return () => clearTimeout(temporizador);
  }, [aviso]);

  if (!usuario) return null;

  const idsActuales = usuario.intereses.map((i) => i.id);
  const cambioNombre = nombre.trim() !== usuario.nombre;
  const cambioIntereses =
    elegidos.length !== idsActuales.length || elegidos.some((id) => !idsActuales.includes(id));
  const faltan = MINIMO_INTERESES - elegidos.length;
  const nombrePlan = membresia?.plan.nombre ?? 'Gratuito';
  const esGratis = !membresia || membresia.plan.codigo === 'GRATUITO';

  function alternar(id: number) {
    setAviso('');
    setElegidos((actuales) =>
      actuales.includes(id) ? actuales.filter((e) => e !== id) : [...actuales, id],
    );
  }

  async function guardar() {
    setError('');
    setAviso('');
    const limpio = nombre.trim();
    if (limpio.length < 2) {
      setError('El nombre debe tener al menos 2 caracteres');
      return;
    }
    if (faltan > 0) {
      setError(`Elige al menos ${MINIMO_INTERESES} intereses`);
      return;
    }
    setGuardando(true);
    try {
      if (cambioNombre) actualizarUsuario(await actualizarNombre(limpio));
      if (cambioIntereses) actualizarUsuario(await guardarIntereses(elegidos));
      setEditandoIntereses(false);
      setAviso('Guardamos tus cambios');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos guardar tus cambios');
    } finally {
      setGuardando(false);
    }
  }

  const hayCambios = cambioNombre || cambioIntereses;

  const tarjeta = (
    <View style={[styles.tarjeta, vidrio, !esMovil && styles.tarjetaWeb]}>
      <View style={esMovil ? styles.avatarMovil : styles.avatarWeb}>
        <AvatarManzana tamano={esMovil ? 88 : 110} />
        <View style={[styles.lapiz, vertical('#D6F2A6', '#8EC94F')]}>
          <Icono nombre="pen" tamano={14} color="#2E4A12" grosor={2.4} />
        </View>
      </View>
      <View style={esMovil ? styles.flex : styles.centrado}>
        <Text style={[styles.nombre, !esMovil && styles.textoCentro]}>{usuario.nombre}</Text>
        <Text style={[styles.detalle, !esMovil && styles.textoCentro]}>
          {nombreRol(usuario.rol)} · @{usuario.usuario}
        </Text>
        <View style={[styles.filaPlan, !esMovil && styles.filaCentro]}>
          <Insignia texto={`Plan ${nombrePlan}`} />
          {esGratis ? (
            <Pressable onPress={() => router.push('/membresia')} accessibilityRole="link">
              <Text style={styles.enlace}>{esMovil ? 'Mejorar' : 'Mejorar a Premium'}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
      {!esMovil ? (
        <View style={styles.contadores}>
          <Contador valor={totalFavoritos} texto="favoritos" />
          <Contador valor={totalEnPlan} texto="en mi plan" />
          <Contador valor={rutasGuardadas} texto="rutas" />
        </View>
      ) : null}
    </View>
  );

  const menu = (
    <View style={[styles.menu, !esMovil && [vidrio, styles.menuWeb]]}>
      {!esMovil ? (
        <FilaMenu
          icono="user"
          texto="Mi perfil"
          degradado={['#E3F7F3', '#8FD9CC']}
          onPress={() => undefined}
          activa
        />
      ) : null}
      <FilaMenu
        icono="heart"
        texto="Favoritos"
        degradado={['#FDE3EC', '#E8869F']}
        onPress={() => router.push('/favoritos')}
        derecha={
          <>
            {totalFavoritos > 0 ? (
              <View style={styles.burbujaRoja}>
                <Text style={styles.textoBurbuja}>{totalFavoritos}</Text>
              </View>
            ) : null}
            {esMovil ? <Icono nombre="chev" tamano={16} color="#A495A0" grosor={2.4} /> : null}
          </>
        }
      />
      <FilaMenu
        icono="crown"
        texto="Membresía"
        degradado={['#FFF1C4', '#F5C84A']}
        onPress={() => router.push('/membresia')}
        derecha={
          <>
            <Insignia texto={nombrePlan} chica />
            {esMovil ? <Icono nombre="chev" tamano={16} color="#A495A0" grosor={2.4} /> : null}
          </>
        }
      />
      <FilaMenu
        icono="logout"
        texto="Cerrar sesión"
        degradado={['#FDE2DF', '#F5A39B']}
        onPress={cerrarSesion}
        rojo
      />
    </View>
  );

  const datos = (
    <View style={esMovil ? styles.gap : styles.gridDatos}>
      <View style={!esMovil && styles.mitad}>
        <Input
          etiqueta="Nombre o apodo"
          icono="user"
          colorIcono="#2AA898"
          value={nombre}
          onChangeText={(t) => {
            setAviso('');
            setNombre(t);
          }}
          maxLength={80}
          compacto={esMovil}
        />
      </View>
      <View style={!esMovil && styles.mitad}>
        <Input
          etiqueta={usuario.correo ? 'Correo electrónico' : 'Celular'}
          icono={usuario.correo ? 'mail' : 'smartphone'}
          colorIcono="#2AA898"
          value={usuario.correo ?? usuario.telefono ?? ''}
          editable={false}
          compacto={esMovil}
        />
      </View>
    </View>
  );

  const avisos =
    aviso || error ? (
      <View style={[styles.avisos, !esMovil && styles.avisosWeb]}>
        {aviso ? <Alerta mensaje={aviso} tipo="exito" /> : null}
        {error ? <Alerta mensaje={error} /> : null}
      </View>
    ) : null;

  const textoElegidos = (
    <Text style={styles.detalle}>
      <Text style={styles.negrita}>{elegidos.length} elegidos</Text> · mínimo {MINIMO_INTERESES}
    </Text>
  );

  if (esMovil) {
    return (
      <Screen tono="menta" pestanas estiloContenido={styles.contenidoMovil}>
        <View style={styles.cabecera}>
          <Titulo
            texto="Hola,"
            acento={primerNombre(usuario.nombre)}
            color="turquesa"
            tamano={25}
          />
          {hayCambios ? (
            <Pressable onPress={guardar} disabled={guardando} accessibilityRole="button">
              <Text style={styles.enlace}>{guardando ? 'Guardando…' : 'Guardar cambios'}</Text>
            </Pressable>
          ) : null}
        </View>
        {tarjeta}
        <View style={styles.contadores}>
          <Contador valor={totalFavoritos} texto="favoritos" />
          <Contador valor={totalEnPlan} texto="en mi plan" />
          <Contador valor={rutasGuardadas} texto="rutas guardadas" />
        </View>
        {avisos}
        <TituloSeccion texto="Tus datos" tamano={15} />
        {datos}
        <TituloSeccion
          texto="Tus intereses"
          tamano={15}
          derecha={
            <Pressable
              onPress={() => setEditandoIntereses(!editandoIntereses)}
              accessibilityRole="button"
            >
              <Text style={styles.enlace}>{editandoIntereses ? 'Listo' : 'Editar'}</Text>
            </Pressable>
          }
        />
        {editandoIntereses ? textoElegidos : null}
        <View style={styles.chips}>
          {(editandoIntereses ? categorias : categorias.filter((c) => elegidos.includes(c.id))).map(
            (c) => (
              <Chip
                key={c.id}
                etiqueta={c.nombre}
                icono="categoria"
                seleccionado={editandoIntereses && elegidos.includes(c.id)}
                onPress={editandoIntereses ? () => alternar(c.id) : undefined}
              />
            ),
          )}
        </View>
        {menu}
      </Screen>
    );
  }

  return (
    <Screen tono="menta" pestanas anchoMaximo={1440} estiloContenido={styles.contenidoWeb}>
      <View style={styles.columnas}>
        <View style={styles.lateral}>
          {tarjeta}
          {menu}
        </View>
        <View style={styles.flex}>
          <View style={styles.cabeceraWeb}>
            <View style={styles.flex}>
              <Titulo
                texto="Hola,"
                acento={primerNombre(usuario.nombre)}
                color="turquesa"
                tamano={44}
              />
              <Text style={styles.subtituloWeb}>
                Edita tus datos y lo que te gusta para que tus recomendaciones sean más tuyas.
              </Text>
            </View>
            <Button
              titulo="Guardar cambios"
              iconoIzquierda="check"
              cargando={guardando}
              deshabilitado={!hayCambios}
              onPress={guardar}
            />
          </View>
          {avisos}
          <Aparecer visible retraso={120}>
            <View style={[styles.caja, vidrio]}>
              <TituloSeccion texto="Tus datos" />
              {datos}
            </View>
          </Aparecer>
          <Aparecer visible retraso={240}>
            <View style={[styles.caja, styles.ultimaCaja, vidrio]}>
              <TituloSeccion texto="Tus intereses" derecha={textoElegidos} />
              <View style={styles.gridIntereses}>
                {categorias.map((c) => (
                  <Pressable
                    key={c.id}
                    onPress={() => alternar(c.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: elegidos.includes(c.id) }}
                    accessibilityLabel={c.nombre}
                    style={[
                      styles.celda,
                      elegidos.includes(c.id) && [
                        vertical('#F6FDEA', '#E1F4C6'),
                        styles.celdaActiva,
                      ],
                    ]}
                  >
                    {elegidos.includes(c.id) ? (
                      <View style={[styles.check, vertical('#A8DC6C', '#5EA832')]}>
                        <Icono nombre="check" tamano={10} color="#FFFFFF" grosor={3.2} />
                      </View>
                    ) : null}
                    <MosaicoCategoria etiqueta={c.nombre} tamano={44} ancho={120} />
                  </Pressable>
                ))}
              </View>
            </View>
          </Aparecer>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  gap: { gap: 8 },
  contenidoMovil: { paddingHorizontal: 18, paddingTop: 18, gap: 12 },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  enlace: { fontFamily: fonts.extrabold, fontSize: 12.5, color: '#4E8A2A' },
  tarjeta: { borderRadius: 24, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  tarjetaWeb: { flexDirection: 'column', padding: 22, gap: 8 },
  avatarMovil: { width: 92, alignItems: 'center' },
  avatarWeb: { marginVertical: 8 },
  lapiz: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  centrado: { alignItems: 'center' },
  nombre: { fontFamily: fonts.extrabold, fontSize: 17, color: '#3A2E39' },
  detalle: { fontFamily: fonts.semibold, fontSize: 11.5, color: '#7A6874', marginTop: 2 },
  textoCentro: { textAlign: 'center' },
  filaPlan: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 7 },
  filaCentro: { justifyContent: 'center' },
  contadores: { flexDirection: 'row', gap: 8, alignSelf: 'stretch', marginTop: 4 },
  contador: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  valorContador: { fontFamily: fonts.extrabold, fontSize: 19, lineHeight: 22, color: '#3A2E39' },
  textoContador: { fontFamily: fonts.bold, fontSize: 10.5, color: '#7A6874' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  menu: { gap: 7 },
  menuWeb: { borderRadius: 24, padding: 12 },
  filaMenu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
  },
  filaActiva: { boxShadow: '0px 0px 0px 2px #7FD3C6' },
  cuadroMenu: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  textoMenu: { fontFamily: fonts.extrabold, fontSize: 13.5, color: '#3A2E39' },
  textoRojo: { color: '#C23A33' },
  derechaMenu: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 6 },
  burbujaRoja: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#D9483F',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  textoBurbuja: { fontFamily: fonts.extrabold, fontSize: 10, color: '#FFFFFF' },
  negrita: { fontFamily: fonts.extrabold, color: '#2E4A12' },
  contenidoWeb: { paddingHorizontal: 56, paddingBottom: 24 },
  columnas: { flexDirection: 'row', gap: 26, alignItems: 'flex-start' },
  lateral: { width: 340, gap: 14 },
  cabeceraWeb: { flexDirection: 'row', alignItems: 'flex-end', gap: 20, marginBottom: 18 },
  subtituloWeb: { fontFamily: fonts.semibold, fontSize: 15, color: '#7A6874', marginTop: 6 },
  caja: { borderRadius: 26, paddingVertical: 20, paddingHorizontal: 22, gap: 12, marginBottom: 18 },
  ultimaCaja: { marginBottom: 0 },
  avisos: { gap: 8 },
  avisosWeb: { marginBottom: 18 },
  gridDatos: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  mitad: { width: '48.5%' },
  gridIntereses: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  celda: {
    width: '18.8%',
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  celdaActiva: { boxShadow: '0px 0px 0px 2.5px #8EC94F' },
  check: {
    position: 'absolute',
    right: 6,
    top: 6,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    zIndex: 2,
  },
});
