import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Alerta,
  AvatarManzana,
  BarraBusqueda,
  Brillo,
  Button,
  Cargando,
  Chip,
  Icono,
  Insignia,
  MapaEventos,
  PortadaEvento,
  Screen,
  Segmentado,
  TarjetaEvento,
  Titulo,
} from '@/components';
import { useEsMovil } from '@/hooks/useEsMovil';
import { useRetrasado } from '@/hooks/useRetrasado';
import { fechaCorta } from '@/lib/formato';
import { proximosDias, rangoDeFecha, type FiltroFecha } from '@/lib/fechasBusqueda';
import { buscarEventos, listarCategorias, listarDistritos } from '@/services/eventos';
import { fonts, layout, vertical, vidrio } from '@/theme';
import type { Categoria, Evento } from '@/types';
import { useVentana } from '@/hooks/useVentana';

const ANCHO_WEB = layout.anchoWeb;
const ANCHO_FILTROS = 300;
const DIAS_PARA_ELEGIR = 14;

const opcionesFecha: { valor: FiltroFecha; etiqueta: string }[] = [
  { valor: 'todas', etiqueta: 'Cualquier fecha' },
  { valor: 'hoy', etiqueta: 'Hoy' },
  { valor: 'finde', etiqueta: 'Este finde' },
  { valor: 'dia', etiqueta: 'Elegir fecha' },
];

export default function BuscarScreen() {
  const esMovil = useEsMovil();
  const { width } = useVentana();

  // Al tocar un hashtag en el detalle llega ?q=#jazz
  const { q } = useLocalSearchParams<{ q?: string }>();
  const [texto, setTexto] = useState(q ?? '');
  const [qAnterior, setQAnterior] = useState(q);
  if (q !== qAnterior) {
    setQAnterior(q);
    setTexto(q ?? '');
  }
  const [categoriaId, setCategoriaId] = useState<number>();
  const [distrito, setDistrito] = useState<string>();
  const [filtroFecha, setFiltroFecha] = useState<FiltroFecha>('todas');
  const [dia, setDia] = useState<string>();
  const [vista, setVista] = useState<'lista' | 'mapa'>('lista');
  const [verFiltros, setVerFiltros] = useState(false);
  const [elegidoId, setElegidoId] = useState<number>();

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [distritos, setDistritos] = useState<string[]>([]);
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');
  const [errorFavorito, setErrorFavorito] = useState('');
  const [intento, setIntento] = useState(0);

  const textoBuscado = useRetrasado(texto.trim());
  // Está cargando mientras la última respuesta no sea de los filtros actuales
  const clave = JSON.stringify([textoBuscado, categoriaId, distrito, filtroFecha, dia, intento]);
  const [claveResuelta, setClaveResuelta] = useState('');
  const cargando = clave !== claveResuelta;

  useEffect(() => {
    listarCategorias()
      .then(setCategorias)
      .catch(() => setCategorias([]));
    listarDistritos()
      .then(setDistritos)
      .catch(() => setDistritos([]));
  }, []);

  useEffect(() => {
    // Si cambian los filtros antes de que responda, esa respuesta ya no sirve
    let vigente = true;
    buscarEventos({
      texto: textoBuscado,
      categoriaId,
      distrito,
      rango: rangoDeFecha(filtroFecha, dia),
    })
      .then((datos) => {
        if (!vigente) return;
        setEventos(datos.eventos);
        setTotal(datos.total);
        setError('');
      })
      .catch((e: Error) => {
        if (!vigente) return;
        setEventos([]);
        setError(e.message);
      })
      .finally(() => {
        if (vigente) setClaveResuelta(clave);
      });
    return () => {
      vigente = false;
    };
  }, [clave, textoBuscado, categoriaId, distrito, filtroFecha, dia]);

  const hayFiltros = Boolean(texto.trim() || categoriaId || distrito || filtroFecha !== 'todas');

  function limpiarFiltros() {
    setTexto('');
    setCategoriaId(undefined);
    setDistrito(undefined);
    setFiltroFecha('todas');
    setDia(undefined);
  }

  function elegirFecha(valor: FiltroFecha) {
    setFiltroFecha(valor);
    // Al elegir "Elegir fecha" se marca hoy para que la búsqueda tenga un día
    setDia(valor === 'dia' ? (dia ?? proximosDias(1)[0]) : undefined);
  }

  const esWeb = Platform.OS === 'web';
  const columnas = width >= 1280 ? 3 : 2;
  const anchoContenido = Math.min(width, ANCHO_WEB) - 56 - ANCHO_FILTROS - 28;
  const anchoTarjeta = (anchoContenido - 18 * (columnas - 1)) / columnas;
  const verDetalle = (id: number) => router.push(`/evento/${id}`);
  const categoriaElegida = categorias.find((c) => c.id === categoriaId);
  const textoFecha = opcionesFecha.find((o) => o.valor === filtroFecha)?.etiqueta.toLowerCase();

  // "12 planes en Barranco este finde"
  const resumenTexto = cargando ? 'Buscando...' : `${total} ${total === 1 ? 'plan' : 'planes'}`;
  const detalleResumen = [
    distrito ? `en ${distrito}` : '',
    filtroFecha === 'hoy' || filtroFecha === 'finde'
      ? textoFecha
      : filtroFecha === 'dia' && dia
        ? `el ${fechaCorta(`${dia}T12:00:00-05:00`)}`
        : '',
  ]
    .filter(Boolean)
    .join(' ');

  const segmentado = (grande = false) => (
    <Segmentado
      grande={grande}
      opciones={[
        { valor: 'lista', etiqueta: 'Lista', icono: 'list' },
        { valor: 'mapa', etiqueta: 'Mapa', icono: 'map' },
      ]}
      valor={vista}
      onCambiar={setVista}
    />
  );

  const botonFiltros = (
    <Pressable
      onPress={() => setVerFiltros(!verFiltros)}
      accessibilityRole="button"
      accessibilityLabel="Filtros"
      style={[styles.botonFiltros, vertical('#FFE2AE', '#F2A03D')]}
    >
      <Brillo redondo />
      <Icono nombre="sliders" tamano={18} color="#5A3A10" />
    </Pressable>
  );

  const etiquetaGrupo = (texto: string) => <Text style={styles.etiquetaGrupo}>{texto}</Text>;

  const filtros = (
    <>
      {categorias.length > 0 ? (
        <View style={styles.grupo}>
          {etiquetaGrupo('Categoría')}
          <View style={styles.envolver}>
            {categorias.map((categoria) => (
              <Chip
                key={categoria.id}
                etiqueta={categoria.nombre}
                icono="categoria"
                seleccionado={categoria.id === categoriaId}
                onPress={() =>
                  setCategoriaId(categoria.id === categoriaId ? undefined : categoria.id)
                }
              />
            ))}
          </View>
        </View>
      ) : null}
      {distritos.length > 0 ? (
        <View style={styles.grupo}>
          {etiquetaGrupo('Distrito')}
          <View style={styles.envolver}>
            {distritos.map((nombre) => (
              <Chip
                key={nombre}
                etiqueta={nombre}
                quitar={false}
                seleccionado={nombre === distrito}
                onPress={() => setDistrito(nombre === distrito ? undefined : nombre)}
              />
            ))}
          </View>
        </View>
      ) : null}
      <View style={styles.grupo}>
        {etiquetaGrupo('Fecha')}
        <View style={styles.envolver}>
          {opcionesFecha.map((opcion) => (
            <Chip
              key={opcion.valor}
              etiqueta={opcion.etiqueta}
              quitar={false}
              seleccionado={opcion.valor === filtroFecha}
              onPress={() => elegirFecha(opcion.valor)}
            />
          ))}
        </View>
        {filtroFecha === 'dia' ? (
          <View style={styles.envolver}>
            {proximosDias(DIAS_PARA_ELEGIR).map((opcion) => (
              <Chip
                key={opcion}
                etiqueta={fechaCorta(`${opcion}T12:00:00-05:00`)}
                quitar={false}
                seleccionado={opcion === dia}
                onPress={() => setDia(opcion)}
              />
            ))}
          </View>
        ) : null}
      </View>
    </>
  );

  // Filtros activos en píldoras ámbar con ✕ (y los que faltan, con su flecha para abrir el panel)
  const filtrosActivos = (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.filaActivos}
      style={styles.sangriaDerecha}
    >
      {categoriaElegida ? (
        <Chip
          etiqueta={categoriaElegida.nombre}
          seleccionado
          quitar
          onPress={() => setCategoriaId(undefined)}
        />
      ) : (
        <Chip etiqueta="Categoría" desplegable onPress={() => setVerFiltros(true)} />
      )}
      {distrito ? (
        <Chip etiqueta={distrito} seleccionado quitar onPress={() => setDistrito(undefined)} />
      ) : (
        <Chip etiqueta="Distrito" desplegable onPress={() => setVerFiltros(true)} />
      )}
      {filtroFecha !== 'todas' ? (
        <Chip
          etiqueta={
            filtroFecha === 'dia' && dia
              ? fechaCorta(`${dia}T12:00:00-05:00`)
              : (opcionesFecha.find((o) => o.valor === filtroFecha)?.etiqueta ?? '')
          }
          seleccionado
          quitar
          onPress={() => elegirFecha('todas')}
        />
      ) : (
        <Chip etiqueta="Fecha" desplegable onPress={() => setVerFiltros(true)} />
      )}
    </ScrollView>
  );

  const resumen = (
    <View style={styles.resumen}>
      <Text style={styles.textoResumen}>
        {resumenTexto}{' '}
        {detalleResumen ? <Text style={styles.textoResumenSuave}>{detalleResumen}</Text> : null}
      </Text>
      {hayFiltros ? (
        <Pressable onPress={limpiarFiltros} accessibilityRole="button">
          <Text style={styles.enlace}>Limpiar filtros</Text>
        </Pressable>
      ) : null}
    </View>
  );

  const estado =
    cargando && eventos.length === 0 ? (
      <View style={styles.estado}>
        <Cargando mensaje="Buscando planes cerca de ti..." />
      </View>
    ) : error ? (
      <View style={styles.estado}>
        <Alerta mensaje={error} />
        <Button
          titulo="Reintentar"
          variante="contorno"
          iconoIzquierda="retry"
          onPress={() => setIntento((numero) => numero + 1)}
        />
      </View>
    ) : eventos.length === 0 ? (
      <View style={[styles.estado, styles.vacio]}>
        <View style={[styles.ilustracion, vertical('#FFF4D6', '#F2CC6B')]}>
          <Brillo />
          <Icono nombre="search" tamano={54} color="#3A2E39" grosor={1.8} />
        </View>
        <Titulo
          texto="No encontramos"
          acento="planes"
          color="ambar"
          tamano={24}
          style={styles.centrado}
        />
        <Text style={styles.textoVacio}>
          {hayFiltros
            ? 'No hay eventos con esos filtros. Prueba otra fecha o quita algún filtro.'
            : 'No hay eventos próximos por ahora.'}
        </Text>
        {hayFiltros ? (
          <Button titulo="Limpiar filtros" iconoIzquierda="x" onPress={limpiarFiltros} />
        ) : null}
      </View>
    ) : null;

  if (esMovil) {
    const mapaPantalla = vista === 'mapa' && esWeb && !error;
    if (mapaPantalla) {
      return (
        <View style={styles.flex}>
          <MapaEventos
            eventos={eventos}
            onVerDetalle={verDetalle}
            style={StyleSheet.absoluteFill}
            margenTarjeta={92}
          />
          <View style={styles.sobreMapa} pointerEvents="box-none">
            <BarraBusqueda valor={texto} onCambiar={setTexto} derecha={botonFiltros} />
            <View style={styles.filaMapa}>
              <View style={[styles.segMapa, vidrio]}>{segmentado()}</View>
              {filtrosActivos}
            </View>
            {verFiltros ? <View style={[styles.panelMovil, vidrio]}>{filtros}</View> : null}
          </View>
        </View>
      );
    }
    return (
      <Screen tono="crema" pestanas estiloContenido={styles.contenidoMovil}>
        <View style={styles.cabecera}>
          <Titulo texto="Encuentra tu" acento="plan" color="ambar" tamano={26} />
          <AvatarManzana tamano={42} onPress={() => router.push('/perfil')} />
        </View>
        <BarraBusqueda valor={texto} onCambiar={setTexto} derecha={botonFiltros} />
        {segmentado()}
        {filtrosActivos}
        {verFiltros ? <View style={[styles.panelMovil, vidrio]}>{filtros}</View> : null}
        {resumen}
        {errorFavorito ? <Alerta mensaje={errorFavorito} /> : null}
        {vista === 'mapa' && !esWeb ? (
          <MapaEventos
            eventos={eventos}
            onVerDetalle={verDetalle}
            onVerLista={() => setVista('lista')}
          />
        ) : null}
        {estado ?? (
          <View style={[styles.lista, cargando && styles.actualizando]}>
            {eventos.map((evento, i) => (
              <TarjetaEvento
                key={evento.id}
                indice={i}
                evento={evento}
                compacta
                onPress={() => verDetalle(evento.id)}
                onErrorFavorito={setErrorFavorito}
              />
            ))}
          </View>
        )}
      </Screen>
    );
  }

  if (vista === 'mapa') {
    return (
      <Screen
        tono="crema"
        pestanas
        anchoMaximo={ANCHO_WEB}
        estiloContenido={styles.contenidoWeb}
        scroll={false}
      >
        <View style={styles.dosColumnasMapa}>
          <View style={[styles.listaMapa, vidrio]}>
            <Titulo texto="Encuentra tu" acento="plan" color="ambar" tamano={28} />
            <BarraBusqueda
              valor={texto}
              onCambiar={setTexto}
              placeholder="Busca eventos o lugares"
              derecha={botonFiltros}
              style={styles.barraPequena}
            />
            <View style={styles.envolver}>
              {categoriaElegida ? (
                <Chip
                  etiqueta={categoriaElegida.nombre}
                  seleccionado
                  quitar
                  onPress={() => setCategoriaId(undefined)}
                />
              ) : null}
              {distrito ? (
                <Chip
                  etiqueta={distrito}
                  seleccionado
                  quitar
                  onPress={() => setDistrito(undefined)}
                />
              ) : null}
              {filtroFecha !== 'todas' ? (
                <Chip
                  etiqueta={opcionesFecha.find((o) => o.valor === filtroFecha)?.etiqueta ?? ''}
                  seleccionado
                  quitar
                  onPress={() => elegirFecha('todas')}
                />
              ) : null}
              {!categoriaElegida ? (
                <Chip etiqueta="Categoría" desplegable onPress={() => setVerFiltros(!verFiltros)} />
              ) : null}
            </View>
            {verFiltros ? <View style={styles.panelMapa}>{filtros}</View> : null}
            <View style={styles.resumen}>
              <Text style={styles.textoResumen}>
                {cargando
                  ? 'Buscando...'
                  : `${total} ${total === 1 ? 'plan' : 'planes'} en el mapa`}
              </Text>
              {hayFiltros ? (
                <Pressable onPress={limpiarFiltros} accessibilityRole="button">
                  <Text style={styles.enlace}>Limpiar filtros</Text>
                </Pressable>
              ) : null}
            </View>
            <ScrollView contentContainerStyle={styles.itemsMapa}>
              {estado ??
                eventos.map((evento) => {
                  const activo = evento.id === elegidoId;
                  return (
                    <Pressable
                      key={evento.id}
                      onPress={() => setElegidoId(evento.id)}
                      style={[
                        styles.itemMapa,
                        activo && [vertical('#F6FDEA', '#E6F6CF'), styles.itemActivo],
                      ]}
                    >
                      <PortadaEvento
                        imagenUrl={evento.imagenUrl}
                        categoria={evento.categoria.nombre}
                        style={styles.fotoItem}
                        tamanoIcono={20}
                      />
                      <View style={styles.flex}>
                        <Insignia texto={evento.categoria.nombre} chica />
                        <Text style={styles.tituloItem} numberOfLines={1}>
                          {evento.titulo}
                        </Text>
                        <Text style={styles.metaItem}>
                          {fechaCorta(evento.fechaInicio).replace(/ \w+$/, '')} ·{' '}
                          {evento.lugar.distrito}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
            </ScrollView>
          </View>
          <View style={styles.zonaMapa}>
            <MapaEventos
              eventos={eventos}
              onVerDetalle={verDetalle}
              style={StyleSheet.absoluteFill}
              elegidoId={elegidoId}
              onElegir={setElegidoId}
            />
            <View style={[styles.segSobreMapa, vidrio]}>{segmentado()}</View>
          </View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen tono="crema" pestanas anchoMaximo={ANCHO_WEB} estiloContenido={styles.contenidoWeb}>
      <View style={styles.dosColumnas}>
        <View style={[styles.lateral, vidrio]}>
          <View style={styles.cabecera}>
            <Text style={styles.tituloFiltros}>Filtros</Text>
            {hayFiltros ? (
              <Pressable onPress={limpiarFiltros} accessibilityRole="button">
                <Text style={styles.enlace}>Limpiar filtros</Text>
              </Pressable>
            ) : null}
          </View>
          {filtros}
        </View>
        <View style={styles.principal}>
          <View style={styles.cabeceraWeb}>
            <View style={styles.flex}>
              <Titulo texto="Encuentra tu" acento="plan" color="ambar" tamano={40} />
              <Text style={styles.subtituloWeb}>
                <Text style={styles.negrita}>{resumenTexto}</Text> {detalleResumen}
              </Text>
            </View>
            <View style={styles.segWeb}>{segmentado()}</View>
          </View>
          <BarraBusqueda
            grande
            valor={texto}
            onCambiar={setTexto}
            derecha={
              <Button
                titulo="Buscar"
                tamano="sm"
                style={styles.botonBuscar}
                onPress={() => setIntento((n) => n + 1)}
              />
            }
          />
          {errorFavorito ? <Alerta mensaje={errorFavorito} /> : null}
          {estado ?? (
            <View style={[styles.grilla, cargando && styles.actualizando]}>
              {eventos.map((evento, i) => (
                <TarjetaEvento
                  key={evento.id}
                  indice={i}
                  evento={evento}
                  style={{ width: anchoTarjeta }}
                  onPress={() => verDetalle(evento.id)}
                  onErrorFavorito={setErrorFavorito}
                />
              ))}
            </View>
          )}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  centrado: { textAlign: 'center' },
  contenidoMovil: { paddingHorizontal: 18, paddingTop: 18, gap: 12 },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  botonFiltros: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: '#F7BE6A',
  },
  sangriaDerecha: { marginRight: -18, flexGrow: 0 },
  filaActivos: { gap: 7, paddingRight: 18, paddingVertical: 2 },
  panelMovil: { borderRadius: 22, padding: 14, gap: 12 },
  grupo: { gap: 8 },
  etiquetaGrupo: {
    fontFamily: fonts.extrabold,
    fontSize: 11.5,
    letterSpacing: 0.6,
    color: '#7A6874',
    textTransform: 'uppercase',
    marginTop: 4,
  },
  envolver: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  resumen: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 2,
  },
  textoResumen: { fontFamily: fonts.extrabold, fontSize: 13, color: '#3A2E39', flexShrink: 1 },
  textoResumenSuave: { fontFamily: fonts.bold, color: '#7A6874' },
  enlace: { fontFamily: fonts.extrabold, fontSize: 12, color: '#4E8A2A' },
  lista: { gap: 9 },
  actualizando: { opacity: 0.6 },
  estado: { minHeight: 260, justifyContent: 'center', gap: 14 },
  vacio: { alignItems: 'center', paddingHorizontal: 18 },
  ilustracion: {
    width: 120,
    height: 120,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    boxShadow: '0px 18px 30px rgba(80, 100, 130, 0.18), inset 0px -8px 14px rgba(0,0,0,0.06)',
    marginBottom: 8,
  },
  textoVacio: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: '#7A6874',
    textAlign: 'center',
  },
  sobreMapa: { position: 'absolute', top: 18, left: 14, right: 14, gap: 10 },
  filaMapa: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  segMapa: { width: 170, borderRadius: 999, padding: 0 },
  contenidoWeb: { paddingHorizontal: 28, paddingBottom: 30, gap: 0 },
  dosColumnas: { flexDirection: 'row', alignItems: 'flex-start', gap: 28 },
  lateral: {
    width: ANCHO_FILTROS,
    borderRadius: 26,
    paddingVertical: 20,
    paddingHorizontal: 18,
    gap: 10,
  },
  tituloFiltros: { fontFamily: fonts.extrabold, fontSize: 17, color: '#3A2E39' },
  principal: { flex: 1, gap: 18 },
  cabeceraWeb: { flexDirection: 'row', alignItems: 'flex-end', gap: 20 },
  subtituloWeb: { fontFamily: fonts.semibold, fontSize: 14, color: '#7A6874', marginTop: 6 },
  negrita: { fontFamily: fonts.extrabold, color: '#3A2E39' },
  segWeb: { width: 240 },
  botonBuscar: { paddingHorizontal: 22 },
  grilla: { flexDirection: 'row', flexWrap: 'wrap', gap: 18 },
  dosColumnasMapa: { flex: 1, flexDirection: 'row', gap: 22, paddingTop: 8, minHeight: 640 },
  listaMapa: { width: 330, borderRadius: 26, paddingVertical: 18, paddingHorizontal: 14, gap: 10 },
  barraPequena: { minHeight: 44 },
  panelMapa: { gap: 8 },
  itemsMapa: { gap: 8, paddingBottom: 8 },
  itemMapa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 9,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
  },
  itemActivo: { boxShadow: '0px 0px 0px 2px #8EC94F' },
  fotoItem: { width: 58, height: 58, borderRadius: 14, borderWidth: 2, borderColor: '#FFFFFF' },
  tituloItem: { fontFamily: fonts.extrabold, fontSize: 13, color: '#3A2E39', marginTop: 4 },
  metaItem: { fontFamily: fonts.semibold, fontSize: 11, color: '#7A6874', marginTop: 2 },
  zonaMapa: {
    flex: 1,
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    boxShadow: '0px 18px 40px rgba(170, 130, 70, 0.18)',
  },
  segSobreMapa: { position: 'absolute', right: 18, top: 18, width: 230, borderRadius: 999 },
});
