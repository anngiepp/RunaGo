import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useEsMovil } from '@/hooks/useEsMovil';
import { useSubirFoto } from '@/hooks/useSubirFoto';
import { esLimitePlan } from '@/lib/api';
import { distritosLima } from '@/lib/distritos';
import { fechaCorta, horaCorta } from '@/lib/formato';
import { aDatosEvento, fechaLimaIso, validarEvento, type ErroresEvento, type ValoresEvento } from '@/lib/formularioEvento';
import { volverAlPanel } from '@/lib/navegacion';
import { listarCategorias } from '@/services/eventos';
import { obtenerMembresia } from '@/services/membresia';
import { fonts, vidrio } from '@/theme';
import type { Categoria, DatosEvento, Membresia } from '@/types';
import { Alerta } from './Alerta';
import { AlertaLimite } from './AlertaLimite';
import { Brillo } from './Brillo';
import { Button } from './Button';
import { Chip } from './Chip';
import { Icono } from './Icono';
import { Input } from './Input';
import { MapaDecorativo } from './MapaDecorativo';
import { PortadaEvento } from './PortadaEvento';
import { Segmentado } from './Segmentado';
import { Bolita, Titulo } from './Titulo';

type Props = {
  inicial: ValoresEvento;
  tituloBoton: string;
  nuevo?: boolean;
  onGuardar: (datos: DatosEvento) => Promise<void>;
};

const VISIBLES = 10;

function Seccion({ titulo }: { titulo: string }) {
  return (
    <View style={styles.seccion}>
      <Bolita />
      <Text style={styles.tituloSeccion}>{titulo}</Text>
    </View>
  );
}

function Etiqueta({ texto, derecha }: { texto: string; derecha?: string }) {
  return (
    <View style={styles.filaEtiqueta}>
      <Text style={styles.etiqueta}>{texto}</Text>
      {derecha ? <Text style={styles.contador}>{derecha}</Text> : null}
    </View>
  );
}

function ErrorCampo({ texto }: { texto?: string }) {
  if (!texto) return null;
  return (
    <View style={styles.filaError}>
      <Icono nombre="alert" tamano={14} color="#C23A33" grosor={2.4} />
      <Text style={styles.error}>{texto}</Text>
    </View>
  );
}

export function FormularioEvento({ inicial, tituloBoton, nuevo = false, onGuardar }: Props) {
  const esMovil = useEsMovil();
  const [valores, setValores] = useState(inicial);
  const [errores, setErrores] = useState<ErroresEvento>({});
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [membresia, setMembresia] = useState<Membresia>();
  const [todas, setTodas] = useState(false);
  const [verDistritos, setVerDistritos] = useState(false);
  const [verUbicacion, setVerUbicacion] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [limite, setLimite] = useState(false);

  useEffect(() => {
    listarCategorias()
      .then(setCategorias)
      .catch(() => setError('No pudimos cargar las categorías. Recarga la página.'));
    obtenerMembresia()
      .then(setMembresia)
      .catch(() => undefined);
  }, []);

  function cambiar<K extends keyof ValoresEvento>(campo: K, valor: ValoresEvento[K]) {
    setValores((actuales) => ({ ...actuales, [campo]: valor }));
    setErrores((actuales) => ({ ...actuales, [campo]: undefined }));
  }

  const subida = useSubirFoto((url) => cambiar('imagenUrl', url));

  // Al elegir el distrito se llena su ubicación aproximada (se puede ajustar)
  function elegirDistrito(nombre: string) {
    const distrito = distritosLima.find((opcion) => opcion.nombre === nombre);
    setValores((actuales) => ({
      ...actuales,
      distrito: nombre,
      ...(distrito && { latitud: String(distrito.latitud), longitud: String(distrito.longitud) }),
    }));
    setErrores((actuales) => ({ ...actuales, distrito: undefined, latitud: undefined, longitud: undefined }));
    setVerDistritos(false);
  }

  async function guardar() {
    setError('');
    setLimite(false);
    const encontrados = validarEvento(valores);
    setErrores(encontrados);
    if (encontrados.latitud || encontrados.longitud) setVerUbicacion(true);
    if (Object.keys(encontrados).length > 0) {
      setError('Revisa los campos marcados en rojo.');
      return;
    }
    setGuardando(true);
    try {
      await onGuardar(aDatosEvento(valores));
    } catch (e) {
      setLimite(esLimitePlan(e));
      setError(e instanceof Error ? e.message : 'No pudimos guardar el evento');
    } finally {
      setGuardando(false);
    }
  }

  // Si el evento es de un distrito que no está en la lista, igual se muestra
  const distritos = distritosLima.map((distrito) => distrito.nombre);
  if (valores.distrito && !distritos.includes(valores.distrito)) distritos.unshift(valores.distrito);

  const categoria = categorias.find((c) => c.id === valores.categoriaId);
  const mostradas = todas ? categorias : categorias.slice(0, VISIBLES);
  const imagen = /^https?:\/\/\S+$/.test(valores.imagenUrl.trim()) ? valores.imagenUrl.trim() : null;
  const inicio = fechaLimaIso(valores.fecha, valores.hora);
  const uso = membresia?.uso;

  const foto = (
    <View style={styles.gapFoto}>
      {esMovil ? null : <Etiqueta texto="Foto principal" derecha="Sube o pega un enlace" />}
      <Pressable
        onPress={subida.elegir}
        disabled={subida.subiendo}
        accessibilityRole="button"
        accessibilityLabel={imagen ? 'Cambiar foto' : 'Subir foto'}
        style={[styles.foto, esMovil ? styles.fotoMovil : styles.fotoWeb]}
      >
        {imagen ? (
          <Image source={{ uri: imagen }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : (
          <PortadaEvento imagenUrl={null} categoria={categoria?.nombre ?? 'Cultura general'} style={StyleSheet.absoluteFill} tamanoIcono={40} />
        )}
        {subida.subiendo ? (
          <View style={[styles.pastillaFoto, vidrio]}>
            <ActivityIndicator size="small" color="#7350B8" />
            <Text style={styles.textoPastillaFoto}>Subiendo…</Text>
          </View>
        ) : imagen ? (
          <View style={[styles.pastillaFoto, vidrio]}>
            <Icono nombre="subir" tamano={15} color="#7350B8" />
            <Text style={styles.textoPastillaFoto}>Cambiar foto</Text>
          </View>
        ) : (
          <View style={[styles.pastillaFoto, styles.pastillaSubir, vidrio]}>
            <Icono nombre="subir" tamano={20} color="#7350B8" />
          </View>
        )}
      </Pressable>
      <ErrorCampo texto={subida.error} />
      <Input
        etiqueta="Enlace de la foto (opcional)"
        sinEtiqueta={!esMovil}
        icono="image"
        colorIcono="#7350B8"
        compacto
        value={valores.imagenUrl}
        onChangeText={(valor) => cambiar('imagenUrl', valor)}
        placeholder="https://..."
        autoCapitalize="none"
        error={errores.imagenUrl}
      />
      <Input
        etiqueta="Hashtags (opcional)"
        sinEtiqueta={!esMovil}
        icono="tag"
        colorIcono="#7350B8"
        compacto
        value={valores.etiquetas}
        onChangeText={(valor) => cambiar('etiquetas', valor)}
        placeholder="#jazz #airelibre #barranco"
        autoCapitalize="none"
        error={errores.etiquetas}
      />
    </View>
  );

  const titulo = (
    <View style={styles.gapChico}>
      <Etiqueta texto="Título" derecha={`${valores.titulo.length}/60`} />
      <Input
        etiqueta="Título"
        sinEtiqueta
        icono="tag"
        colorIcono="#D9483F"
        value={valores.titulo}
        onChangeText={(valor) => cambiar('titulo', valor.slice(0, 60))}
        placeholder="Noche de jazz en azotea"
        error={errores.titulo}
      />
    </View>
  );

  const categoriasCampo = (
    <View style={styles.gapChico}>
      <Etiqueta texto="Categoría" />
      <View style={styles.chips}>
        {mostradas.map((c) => (
          <Chip key={c.id} etiqueta={c.nombre} icono="cat" seleccionado={c.id === valores.categoriaId} onPress={() => cambiar('categoriaId', c.id)} />
        ))}
        {categorias.length > VISIBLES ? (
          <Pressable onPress={() => setTodas(!todas)} accessibilityRole="button" style={[styles.mas, vidrio]}>
            <Text style={styles.textoMas}>{todas ? 'Menos' : `+${categorias.length - VISIBLES}`}</Text>
          </Pressable>
        ) : null}
      </View>
      <ErrorCampo texto={errores.categoriaId} />
    </View>
  );

  const descripcion = (
    <View style={styles.gapChico}>
      <Etiqueta texto="Descripción" derecha={`${valores.descripcion.length}/600`} />
      <Input
        etiqueta="Descripción"
        sinEtiqueta
        value={valores.descripcion}
        onChangeText={(valor) => cambiar('descripcion', valor.slice(0, 600))}
        placeholder="¿Qué va a pasar? ¿Para quién es?"
        multiline
        numberOfLines={3}
        style={styles.multilinea}
        error={errores.descripcion}
      />
    </View>
  );

  const fechas = (
    <View style={[styles.fila, esMovil && styles.filaMovil]}>
      <View style={styles.campo}>
        <Input etiqueta="Fecha (AAAA-MM-DD)" icono="cal" colorIcono="#2F86C2" value={valores.fecha} onChangeText={(v) => cambiar('fecha', v.trim())} placeholder="2026-12-05" error={errores.fecha} />
      </View>
      <View style={styles.campo}>
        <Input etiqueta="Hora de inicio" icono="clock" colorIcono="#2F86C2" value={valores.hora} onChangeText={(v) => cambiar('hora', v.trim())} placeholder="19:30" error={errores.hora} />
      </View>
      {esMovil ? null : (
        <View style={styles.campo}>
          <Input etiqueta="Hora de fin (opcional)" icono="clock" colorIcono="#2F86C2" value={valores.horaFin} onChangeText={(v) => cambiar('horaFin', v)} placeholder="22:00" error={errores.horaFin} />
        </View>
      )}
    </View>
  );

  const distrito = (
    <View style={[styles.gapChico, styles.campo]}>
      <Etiqueta texto="Distrito" />
      <Pressable
        onPress={() => setVerDistritos(!verDistritos)}
        accessibilityRole="button"
        style={[styles.selector, vidrio, errores.distrito ? styles.selectorError : null]}
      >
        <Icono nombre="pin" tamano={18} color="#2F86C2" />
        <Text style={[styles.textoSelector, !valores.distrito && styles.placeholder]}>{valores.distrito || 'Elige un distrito'}</Text>
        <Icono nombre="down" tamano={16} color="#7A6874" />
      </Pressable>
      {verDistritos ? (
        <View style={[styles.listaDistritos, vidrio]}>
          {distritos.map((nombre) => (
            <Chip key={nombre} etiqueta={nombre} seleccionado={nombre === valores.distrito} quitar={false} onPress={() => elegirDistrito(nombre)} />
          ))}
        </View>
      ) : null}
      <ErrorCampo texto={errores.distrito} />
    </View>
  );

  const lugar = (
    <View style={[styles.fila, esMovil && styles.filaMovil]}>
      <View style={styles.campo}>
        <Input etiqueta="Lugar" icono="pin" colorIcono="#2F86C2" value={valores.lugar} onChangeText={(v) => cambiar('lugar', v)} placeholder="Azotea Sonora" error={errores.lugar} />
      </View>
      <View style={styles.campo}>
        <Input etiqueta="Dirección" icono="home" colorIcono="#2F86C2" value={valores.direccion} onChangeText={(v) => cambiar('direccion', v)} placeholder="Av. Grau 340" error={errores.direccion} />
      </View>
      {esMovil ? null : distrito}
    </View>
  );

  const ubicacion = (
    <View style={styles.gapChico}>
      <Text style={styles.enlace} onPress={() => setVerUbicacion(!verUbicacion)}>
        {verUbicacion ? 'Ocultar ubicación exacta' : 'Ajustar ubicación exacta (opcional) →'}
      </Text>
      {verUbicacion ? (
        <>
          <Text style={styles.ayuda}>Al elegir el distrito llenamos su ubicación aproximada. Si conoces el punto exacto, cámbiala.</Text>
          <View style={styles.fila}>
            <View style={styles.campo}>
              <Input etiqueta="Latitud" compacto value={valores.latitud} onChangeText={(v) => cambiar('latitud', v)} placeholder="-12.1211" keyboardType="numbers-and-punctuation" error={errores.latitud} />
            </View>
            <View style={styles.campo}>
              <Input etiqueta="Longitud" compacto value={valores.longitud} onChangeText={(v) => cambiar('longitud', v)} placeholder="-77.0297" keyboardType="numbers-and-punctuation" error={errores.longitud} />
            </View>
          </View>
        </>
      ) : null}
    </View>
  );

  const precio = (
    <View style={styles.gapChico}>
      {esMovil ? <Etiqueta texto="Precio referencial" derecha="la entrada se paga en el lugar" /> : null}
      <View style={styles.fila}>
        <Segmentado
          opciones={[
            { valor: 'libre', etiqueta: 'Libre' },
            { valor: 'precio', etiqueta: 'Con precio' },
          ]}
          valor={valores.gratis ? 'libre' : 'precio'}
          onCambiar={(v) => cambiar('gratis', v === 'libre')}
          style={styles.campo}
        />
        <View style={[styles.campo, styles.precio, vidrio, valores.gratis && styles.precioApagado, errores.precio ? styles.selectorError : null]}>
          <Text style={styles.soles}>S/</Text>
          <Input
            etiqueta="Precio referencial (S/)"
            sinEtiqueta
            compacto
            value={valores.gratis ? '' : valores.precio}
            editable={!valores.gratis}
            onChangeText={(v) => cambiar('precio', v)}
            placeholder={valores.gratis ? 'Libre' : '25'}
            keyboardType="decimal-pad"
            style={styles.entradaPrecio}
          />
          {esMovil ? null : <Text style={styles.ayuda}>se paga en el lugar</Text>}
        </View>
      </View>
      <ErrorCampo texto={errores.precio} />
    </View>
  );

  const errorGeneral = error ? limite ? <AlertaLimite organizador mensaje={error} /> : <Alerta mensaje={error} /> : null;
  const encabezado = (
    <View>
      {esMovil ? null : (
        <Text style={styles.enlace} onPress={volverAlPanel}>
          ← Volver a Mis eventos
        </Text>
      )}
      <Titulo texto={nuevo ? 'Crea tu' : 'Edita tu'} acento="evento" color="lila" tamano={esMovil ? 30 : 52} />
    </View>
  );

  if (esMovil) {
    return (
      <View style={styles.flex}>
        <ScrollView contentContainerStyle={styles.contenidoMovil} keyboardShouldPersistTaps="handled">
          <View style={styles.cabeceraMovil}>
            <Pressable onPress={volverAlPanel} accessibilityRole="button" accessibilityLabel="Cerrar" style={[styles.redondo, vidrio]}>
              <Brillo redondo />
              <Icono nombre="x" tamano={18} color="#3A2E39" grosor={2.6} />
            </Pressable>
            <Text style={styles.textoCabecera}>{nuevo ? 'Nuevo evento' : 'Editar evento'}</Text>
            {uso && uso.limite !== null ? (
              <View style={styles.pastillaUso}>
                <Text style={styles.textoUso}>
                  {uso.usados} de {uso.limite} este mes
                </Text>
              </View>
            ) : null}
          </View>
          {encabezado}
          {foto}
          {titulo}
          {categoriasCampo}
          {descripcion}
          {fechas}
          <Input etiqueta="Hora de fin (opcional)" icono="clock" colorIcono="#2F86C2" value={valores.horaFin} onChangeText={(v) => cambiar('horaFin', v)} placeholder="22:00" error={errores.horaFin} />
          {lugar}
          {distrito}
          {ubicacion}
          {precio}
          {errorGeneral}
        </ScrollView>
        <View style={[styles.pie, vidrio]}>
          <Button titulo="Cancelar" variante="secundario" onPress={volverAlPanel} style={styles.flex} />
          <Button titulo={tituloBoton} iconoIzquierda="mega" cargando={guardando} onPress={guardar} style={styles.flexMas} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.contenidoWeb}>
      {encabezado}
      <View style={styles.columnas}>
        <View style={[styles.tarjeta, vidrio, styles.flexMas]}>
          <Seccion titulo="Lo básico" />
          <View style={styles.fila}>
            <View style={styles.colFoto}>{foto}</View>
            <View style={[styles.campo, styles.gap]}>
              {titulo}
              {categoriasCampo}
            </View>
          </View>
          {descripcion}
          <Seccion titulo="Cuándo y dónde" />
          {fechas}
          {lugar}
          {ubicacion}
          <Seccion titulo="Precio referencial" />
          {precio}
        </View>
        <View style={styles.lateral}>
          <View style={[styles.tarjeta, vidrio]}>
            <Seccion titulo="Así lo verán" />
            <View style={styles.vista}>
              {imagen ? (
                <Image source={{ uri: imagen }} style={StyleSheet.absoluteFill} resizeMode="cover" />
              ) : (
                <PortadaEvento imagenUrl={null} categoria={categoria?.nombre ?? 'Cultura general'} style={StyleSheet.absoluteFill} />
              )}
              <View style={[styles.corazon, vidrio]}>
                <Icono nombre="heart" tamano={15} color="#D9483F" />
              </View>
            </View>
            {categoria ? (
              <View style={styles.alInicio}>
                <Chip etiqueta={categoria.nombre} seleccionado={false} />
              </View>
            ) : null}
            <Text style={styles.tituloVista} numberOfLines={2}>
              {valores.titulo || 'Tu evento'}
            </Text>
            <Text style={styles.detalle}>
              {inicio ? `${fechaCorta(inicio)} · ${horaCorta(inicio)}` : 'Fecha por definir'}
              {valores.distrito ? ` · ${valores.distrito}` : ''}
              {' · '}
              <Text style={styles.verde}>{valores.gratis ? 'Libre' : valores.precio ? `S/ ${valores.precio}` : 'S/ –'}</Text>
            </Text>
            <MapaDecorativo style={styles.mapa} alto={150} ancho={420} pines={categoria ? [{ x: 0.55, y: 0.45, categoria: categoria.nombre, grande: true }] : []} />
          </View>
          <View style={[styles.tarjeta, vidrio]}>
            {membresia ? (
              <>
                <View style={styles.filaEtiqueta}>
                  <Text style={styles.etiqueta}>Plan {membresia.plan.nombre}</Text>
                  {uso && uso.limite !== null ? (
                    <Text style={styles.etiqueta}>
                      {uso.usados} de {uso.limite} este mes
                    </Text>
                  ) : null}
                </View>
                {uso && uso.limite !== null ? (
                  <>
                    <View style={styles.barra}>
                      <View style={[styles.relleno, { width: `${Math.min(100, (uso.usados / uso.limite) * 100)}%` }]} />
                    </View>
                    {nuevo ? (
                      <Text style={styles.ayuda}>
                        {uso.usados >= uso.limite
                          ? 'Llegaste al límite de tu plan este mes.'
                          : uso.limite - uso.usados === 1
                            ? 'Al publicar usarás tu último evento del mes.'
                            : `Al publicar te quedarán ${uso.limite - uso.usados - 1} eventos este mes.`}
                      </Text>
                    ) : null}
                  </>
                ) : null}
              </>
            ) : null}
            {errorGeneral}
            <Button titulo={tituloBoton} tamano="lg" iconoIzquierda="mega" cargando={guardando} onPress={guardar} />
            <Button titulo="Cancelar" variante="secundario" onPress={volverAlPanel} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  flexMas: { flex: 1.5, minWidth: 0 },
  gap: { gap: 20 },
  gapChico: { gap: 8 },
  gapFoto: { gap: 12 },
  alInicio: { alignSelf: 'flex-start' },
  contenidoMovil: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 110, gap: 14 },
  cabeceraMovil: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  redondo: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  textoCabecera: { flex: 1, fontFamily: fonts.bold, fontSize: 13, color: '#7A6874' },
  pastillaUso: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: '#D5EAF8', borderWidth: 1.5, borderColor: '#FFFFFF' },
  textoUso: { fontFamily: fonts.extrabold, fontSize: 11.5, color: '#1F4F73' },
  contenidoWeb: { gap: 18 },
  columnas: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  tarjeta: { borderRadius: 30, padding: 26, gap: 20 },
  lateral: { width: 370, gap: 16 },
  seccion: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tituloSeccion: { fontFamily: fonts.extrabold, fontSize: 16, color: '#3A2E39' },
  filaEtiqueta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4, gap: 8 },
  etiqueta: { fontFamily: fonts.extrabold, fontSize: 12.5, color: '#3A2E39' },
  contador: { fontFamily: fonts.semibold, fontSize: 12, color: '#9A8893' },
  filaError: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 },
  error: { fontFamily: fonts.bold, fontSize: 12, color: '#C23A33' },
  foto: { borderRadius: 24, overflow: 'hidden', borderWidth: 3, borderColor: '#FFFFFF', boxShadow: '0px 10px 22px rgba(90,80,140,0.18)' },
  fotoMovil: { height: 150 },
  fotoWeb: { height: 170 },
  colFoto: { width: 240 },
  pastillaFoto: { position: 'absolute', right: 10, bottom: 10, flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999 },
  pastillaSubir: { width: 40, height: 40, paddingVertical: 0, paddingHorizontal: 0, justifyContent: 'center' },
  textoPastillaFoto: { fontFamily: fonts.extrabold, fontSize: 12, color: '#3A2E39' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 10, rowGap: 12 },
  mas: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999 },
  textoMas: { fontFamily: fonts.extrabold, fontSize: 12, color: '#4E8A2A' },
  multilinea: { minHeight: 88, paddingTop: 14, paddingBottom: 14, lineHeight: 21, textAlignVertical: 'top' },
  fila: { flexDirection: 'row', gap: 18 },
  filaMovil: { flexDirection: 'row' },
  campo: { flex: 1, minWidth: 0 },
  selector: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13, paddingHorizontal: 16, borderRadius: 18 },
  selectorError: { borderColor: '#F2A5A0' },
  textoSelector: { flex: 1, fontFamily: fonts.bold, fontSize: 14, color: '#3A2E39' },
  placeholder: { color: '#9A8893' },
  listaDistritos: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 10, borderRadius: 18 },
  enlace: { fontFamily: fonts.extrabold, fontSize: 13, color: '#4E8A2A' },
  ayuda: { fontFamily: fonts.semibold, fontSize: 12, color: '#7A6874' },
  precio: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 16, paddingRight: 14, borderRadius: 999 },
  precioApagado: { opacity: 0.6 },
  soles: { fontFamily: fonts.extrabold, fontSize: 15, color: '#3A2E39' },
  entradaPrecio: { fontFamily: fonts.extrabold, fontSize: 15 },
  pie: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 18, paddingTop: 14, paddingBottom: 18, borderTopLeftRadius: 28, borderTopRightRadius: 28, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  vista: { height: 150, borderRadius: 20, overflow: 'hidden' },
  corazon: { position: 'absolute', right: 10, top: 10, width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  tituloVista: { fontFamily: fonts.extrabold, fontSize: 15, color: '#3A2E39' },
  detalle: { fontFamily: fonts.semibold, fontSize: 12, color: '#7A6874' },
  verde: { fontFamily: fonts.extrabold, color: '#4E8A2A' },
  mapa: { height: 104, borderRadius: 18, overflow: 'hidden' },
  barra: { height: 7, borderRadius: 4, backgroundColor: 'rgba(230,238,245,0.9)', overflow: 'hidden' },
  relleno: { height: 7, borderRadius: 4, backgroundColor: '#6FB4E6' },
});
