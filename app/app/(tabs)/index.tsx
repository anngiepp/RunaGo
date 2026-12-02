import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import {
  Alerta,
  AvatarManzana,
  BotonFavorito,
  Brillo,
  Button,
  Cargando,
  Icono,
  Insignia,
  Logo,
  MapaDecorativo,
  MosaicoCategoria,
  PortadaEvento,
  Screen,
  TarjetaEvento,
  Titulo,
  TituloSeccion,
} from '@/components';
import { Bolita } from '@/components/Titulo';
import { useAuth } from '@/context/AuthContext';
import { useFavoritos } from '@/context/FavoritosContext';
import { useEsMovil } from '@/hooks/useEsMovil';
import { abrirComoLlegar } from '@/lib/comoLlegar';
import { hoyEnLima, rangoFinDeSemana } from '@/lib/fechasBusqueda';
import { fechaCorta, horaCorta, precioReferencial, primerNombre } from '@/lib/formato';
import { listarCategorias, listarEventos, obtenerRecomendaciones } from '@/services/eventos';
import { fondoCss, fonts, vertical, vidrio, type NombreIcono } from '@/theme';
import type { Categoria, Evento, Recomendaciones } from '@/types';
import { CartaDeslizable, type ControlCarta, type Direccion } from '@/components/CartaDeslizable';

type Filtro = 'recomendados' | 'hoy' | 'semana' | 'finde';

const MS_DIA = 24 * 60 * 60 * 1000;

function precioTexto(precio: number | null) {
  return precio ? `S/ ${precio}` : 'libre';
}

// Los mosaicos empiezan por los intereses del usuario, como en el diseño
function primeroMisIntereses(categorias: Categoria[], idsIntereses: string) {
  const mios = idsIntereses.split(',').map(Number);
  return [...categorias].sort((a, b) => Number(mios.includes(b.id)) - Number(mios.includes(a.id)));
}

function dia(evento: Evento) {
  return hoyEnLima(new Date(evento.fechaInicio));
}

function cumpleFiltro(evento: Evento, filtro: Filtro) {
  const hoy = hoyEnLima();
  if (filtro === 'hoy') return dia(evento) === hoy;
  if (filtro === 'semana') return dia(evento) <= hoyEnLima(new Date(Date.now() + 6 * MS_DIA));
  if (filtro === 'finde') {
    const { desde, hasta } = rangoFinDeSemana();
    return dia(evento) >= desde && dia(evento) <= hasta;
  }
  return true;
}

// Olas de colores detrás de los botones del mazo
function Olas({ alto = 150 }: { alto?: number }) {
  const w = 400;
  const h = alto;
  return (
    <Svg
      width="100%"
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      style={styles.olas}
      pointerEvents="none"
    >
      <Path
        d={`M-20 ${h * 0.72} C ${w * 0.21} ${h * 0.48}, ${w * 0.47} ${h * 0.92}, ${w + 20} ${h * 0.52}`}
        stroke="rgba(142,201,79,0.5)"
        strokeWidth={24}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d={`M-20 ${h * 0.79} C ${w * 0.26} ${h * 0.57}, ${w * 0.51} ${h * 0.98}, ${w + 20} ${h * 0.62}`}
        stroke="rgba(255,255,255,0.95)"
        strokeWidth={3}
        fill="none"
      />
      <Path
        d={`M-20 ${h * 0.64} C ${w * 0.28} ${h * 0.38}, ${w * 0.53} ${h * 0.83}, ${w + 20} ${h * 0.43}`}
        stroke="rgba(169,216,240,0.75)"
        strokeWidth={10}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d={`M-20 ${h * 0.84} C ${w * 0.3} ${h * 0.67}, ${w * 0.56} ${h}, ${w + 20} ${h * 0.71}`}
        stroke="rgba(217,72,63,0.35)"
        strokeWidth={4}
        fill="none"
      />
    </Svg>
  );
}

// Orbe grande de las acciones del mazo (Otro, Guardar, Ver)
function OrbeAccion({
  icono,
  etiqueta,
  tamano,
  degradado,
  color,
  onPress,
  relleno,
}: {
  icono: NombreIcono;
  etiqueta: string;
  tamano: number;
  degradado: string;
  color: string;
  relleno?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      style={styles.orbeAccion}
    >
      <View
        style={[
          styles.orbe,
          { width: tamano, height: tamano, borderRadius: tamano / 2 },
          fondoCss(degradado),
        ]}
      >
        <Brillo redondo />
        <Icono nombre={icono} tamano={tamano * 0.42} color={color} grosor={2.6} relleno={relleno} />
      </View>
      <Text style={styles.textoOrbe}>{etiqueta}</Text>
    </Pressable>
  );
}

export default function ExplorarScreen() {
  const { usuario } = useAuth();
  const { alternarFavorito, esFavorito } = useFavoritos();
  const idsIntereses = usuario?.intereses.map((interes) => interes.id).join(',') ?? '';
  const esMovil = useEsMovil();

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [categoriaId, setCategoriaId] = useState<number>();
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [recomendados, setRecomendados] = useState<Recomendaciones>();
  const [filtro, setFiltro] = useState<Filtro>('recomendados');
  const [indice, setIndice] = useState(0);
  const carta = useRef<ControlCarta>(null);

  const cargar = useCallback((categoria?: number) => {
    return listarEventos({ categoriaId: categoria })
      .then((datos) => {
        setEventos(datos.eventos);
        setError('');
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setCargando(false));
  }, []);

  useEffect(() => {
    cargar();
    // Si fallan las categorías o las recomendaciones, la pantalla igual muestra los eventos
    listarCategorias()
      .then((lista) => setCategorias(primeroMisIntereses(lista, idsIntereses)))
      .catch(() => setCategorias([]));
    obtenerRecomendaciones()
      .then(setRecomendados)
      .catch(() => setRecomendados(undefined));
  }, [cargar, idsIntereses]);

  function elegirCategoria(id?: number) {
    setCategoriaId(id);
    setIndice(0);
    setCargando(true);
    cargar(id);
  }

  function reintentar() {
    setCargando(true);
    cargar(categoriaId);
  }

  // El mazo: recomendaciones (o eventos de la categoría o del filtro elegido)
  const mazo: Evento[] = useMemo(() => {
    if (categoriaId) return eventos;
    if (filtro === 'recomendados')
      return recomendados?.eventos.length ? recomendados.eventos : eventos;
    return eventos.filter((evento) => cumpleFiltro(evento, filtro));
  }, [categoriaId, filtro, eventos, recomendados]);

  const actual = mazo.length ? mazo[indice % mazo.length] : undefined;
  const siguientes =
    mazo.length > 1
      ? [1, 2, 3]
          .map((k) => mazo[(indice + k) % mazo.length])
          .filter((e, i, l) => e.id !== actual?.id && l.indexOf(e) === i)
      : [];
  const deLaSemana = eventos.filter((evento) => cumpleFiltro(evento, 'semana'));

  function avanzar() {
    if (mazo.length) setIndice((i) => (i + 1) % mazo.length);
  }

  // Los botones lanzan la tarjeta como si se arrastrara: X a la izquierda, corazón a la derecha
  function otro() {
    if (carta.current) carta.current.lanzar('izquierda');
    else avanzar();
  }

  function guardar() {
    if (carta.current) carta.current.lanzar('derecha');
    else guardarActual();
  }

  // Cuando la tarjeta ya salió: a la derecha se guarda; si falla, la tarjeta regresa
  async function guardarActual() {
    if (!actual) return;
    try {
      if (!esFavorito(actual.id)) await alternarFavorito(actual.id);
      setAviso('');
      avanzar();
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'No pudimos guardar el evento');
      carta.current?.volver();
    }
  }

  function alSalir(direccion: Direccion) {
    if (direccion === 'derecha') guardarActual();
    else avanzar();
  }

  function ver() {
    if (actual) router.push(`/evento/${actual.id}`);
  }

  async function comoLlegar() {
    if (!actual) return;
    try {
      await abrirComoLlegar({ latitud: actual.latitud, longitud: actual.longitud });
    } catch (e) {
      setAviso(e instanceof Error ? e.message : 'No pudimos abrir Google Maps');
    }
  }

  const nombre = primerNombre(usuario?.nombre ?? '');
  const subtitulo =
    recomendados?.fuente === 'intereses' && usuario?.intereses.length
      ? `Según tus intereses: ${usuario.intereses.map((i) => i.nombre).join(', ')}`
      : 'Lo más guardado en RunaGo esta semana';

  const tarjetaMazo = actual ? (
    <View style={[styles.mazo, !esMovil && styles.mazoWeb]}>
      <CartaDeslizable
        ref={carta}
        clave={actual.id}
        estiloAtras={[styles.atras, vidrio]}
        onSalir={alSalir}
      >
        <View style={[styles.carta, vidrio]}>
          <Pressable
            onPress={ver}
            accessibilityRole="button"
            accessibilityLabel={`Ver ${actual.titulo}`}
          >
            <View>
              <PortadaEvento
                imagenUrl={actual.imagenUrl}
                categoria={actual.categoria.nombre}
                style={esMovil ? styles.fotoMazo : styles.fotoMazoWeb}
                tamanoIcono={44}
              />
              <View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  fondoCss(
                    'linear-gradient(160deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0) 35%)',
                  ),
                ]}
              />
              <View style={styles.chipFoto}>
                <Insignia texto={actual.categoria.nombre} />
              </View>
              {!esMovil ? (
                <View style={[styles.contadorMazo, vidrio]}>
                  <Text style={styles.textoContadorMazo}>
                    {String((indice % mazo.length) + 1).padStart(2, '0')} /{' '}
                    {String(mazo.length).padStart(2, '0')}
                  </Text>
                </View>
              ) : null}
            </View>
            <View
              style={[
                styles.cuerpoCarta,
                !esMovil && styles.cuerpoCartaWeb,
                fondoCss('linear-gradient(180deg, rgba(255,255,255,0.96), rgba(255,255,255,0.85))'),
              ]}
            >
              <View style={styles.filaTitulo}>
                <Text
                  style={[styles.tituloCarta, !esMovil && styles.tituloCartaWeb]}
                  numberOfLines={2}
                >
                  {actual.titulo}
                </Text>
                {dia(actual) === hoyEnLima() ? <Insignia texto="HOY" chica={esMovil} /> : null}
              </View>
              {esMovil ? (
                <>
                  <View style={styles.linea}>
                    <Icono nombre="cal" tamano={12} color="#D9483F" />
                    <Text style={styles.metaCarta}>
                      {fechaCorta(actual.fechaInicio).replace(/ \w+$/, '')} ·{' '}
                      {horaCorta(actual.fechaInicio)}
                      {actual.fechaFin ? ` – ${horaCorta(actual.fechaFin)}` : ''} ·
                    </Text>
                    <Icono nombre="pin" tamano={12} color="#D9483F" />
                    <Text style={styles.metaCarta}>{actual.lugar.distrito}</Text>
                  </View>
                  <Text style={styles.metaCarta}>
                    Precio referencial: {precioTexto(actual.precioReferencia)}
                  </Text>
                </>
              ) : (
                <>
                  <View style={styles.lineaWeb}>
                    <Icono nombre="pin" tamano={15} color="#D9483F" />
                    <Text style={[styles.metaWeb, styles.flex]} numberOfLines={1}>
                      {actual.lugar.nombre} · {actual.lugar.distrito}
                      {actual.lugar.minutosAPie ? ` · ${actual.lugar.minutosAPie} min a pie` : ''}
                    </Text>
                  </View>
                  <View style={styles.lineaWeb}>
                    <Icono nombre="cal" tamano={15} color="#D9483F" />
                    <Text style={[styles.metaWeb, styles.flex]} numberOfLines={1}>
                      {fechaCorta(actual.fechaInicio).replace(/ \w+$/, '')} ·{' '}
                      {horaCorta(actual.fechaInicio)}
                      {actual.fechaFin ? ` – ${horaCorta(actual.fechaFin)}` : ''}
                    </Text>
                  </View>
                  <View style={styles.lineaWeb}>
                    <Icono nombre="tag" tamano={15} color="#D9483F" />
                    <Text style={[styles.metaWeb, styles.flex]} numberOfLines={1}>
                      Precio referencial: {precioTexto(actual.precioReferencia)} · Organiza:{' '}
                      {actual.organizador.nombre}
                    </Text>
                  </View>
                </>
              )}
            </View>
          </Pressable>
          {esMovil ? (
            <View style={styles.corazonCarta}>
              <BotonFavorito eventoId={actual.id} onError={setAviso} />
            </View>
          ) : null}
        </View>
      </CartaDeslizable>
    </View>
  ) : null;

  const orbes = actual ? (
    <View style={styles.orbes}>
      <OrbeAccion
        icono="x"
        etiqueta={esMovil ? 'Otro' : 'Otro plan'}
        tamano={esMovil ? 46 : 60}
        degradado="radial-gradient(circle at 50% 30%, #FFFFFF, #E8EEF2)"
        color="#7A6874"
        onPress={otro}
      />
      <View style={styles.bajar}>
        <OrbeAccion
          icono="heart"
          etiqueta="Guardar"
          tamano={esMovil ? 62 : 78}
          degradado="radial-gradient(circle at 50% 30%, #FDE3EC, #E8869F 70%)"
          color="#FFFFFF"
          relleno="#FFFFFF"
          onPress={guardar}
        />
      </View>
      <OrbeAccion
        icono="arrow"
        etiqueta={esMovil ? 'Ver' : 'Ver detalle'}
        tamano={esMovil ? 46 : 60}
        degradado="radial-gradient(circle at 50% 30%, #EAFBD0, #8EC94F 75%)"
        color="#2E4A12"
        onPress={ver}
      />
    </View>
  ) : null;

  const estadoMazo = cargando ? (
    <View style={styles.estado}>
      <Cargando mensaje="Buscando planes cerca de ti..." />
    </View>
  ) : error && eventos.length === 0 ? (
    <View style={styles.estado}>
      <Alerta mensaje={error} />
      <Button titulo="Reintentar" variante="contorno" iconoIzquierda="retry" onPress={reintentar} />
    </View>
  ) : !actual ? (
    <View style={[styles.estado, styles.vacio]}>
      <Icono nombre="cal" tamano={40} color="#4E8A2A" />
      <Text style={styles.tituloVacio}>No hay planes aquí por ahora</Text>
      <Text style={styles.textoVacio}>Prueba con otra categoría o vuelve más tarde.</Text>
      {categoriaId || filtro !== 'recomendados' ? (
        <Button
          titulo="Ver todos los eventos"
          variante="contorno"
          onPress={() => {
            setFiltro('recomendados');
            elegirCategoria(undefined);
          }}
        />
      ) : null}
    </View>
  ) : null;

  const mosaicos = [
    <MosaicoCategoria
      key="todos"
      etiqueta="Para ti"
      icono="compass"
      degradado={['#DDF5B5', '#7CBF45']}
      seleccionado={!categoriaId}
      onPress={() => elegirCategoria(undefined)}
      tamano={esMovil ? 58 : 66}
    />,
    ...categorias.map((categoria) => (
      <MosaicoCategoria
        key={categoria.id}
        etiqueta={categoria.nombre}
        seleccionado={categoria.id === categoriaId}
        onPress={() => elegirCategoria(categoria.id)}
        tamano={esMovil ? 58 : 66}
      />
    )),
  ];

  if (esMovil) {
    return (
      <Screen
        tono="explorar"
        pestanas
        estiloContenido={styles.contenidoMovil}
        burbujas={[
          { tamano: 26, x: '88%', y: 330 },
          { tamano: 16, x: '4%', y: 520 },
        ]}
      >
        <View style={styles.cabecera}>
          <Logo tamano={20} />
          <AvatarManzana tamano={44} onPress={() => router.push('/perfil')} />
        </View>
        <View>
          <View style={styles.saludo}>
            <Bolita tamano={9} />
            <Text style={styles.hola}>Hola, {nombre}</Text>
          </View>
          <Titulo texto="¿Qué hacemos" acento="hoy?" color="rojo" tamano={28} />
          <Text style={styles.subtitulo}>Suelta el celu un rato. Esto pasa cerca de ti.</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filaMosaicos}
          style={styles.sangria}
        >
          {mosaicos}
        </ScrollView>
        <View>
          <TituloSeccion
            texto={
              categoriaId
                ? (categorias.find((c) => c.id === categoriaId)?.nombre ?? 'Eventos')
                : 'Recomendados para ti'
            }
            tamano={17.5}
          />
          <Text style={styles.detalleSeccion}>
            {categoriaId ? 'Pasa las tarjetas hasta encontrar tu plan' : subtitulo}
          </Text>
        </View>
        {aviso ? <Alerta mensaje={aviso} /> : null}
        {estadoMazo ?? (
          <View>
            {tarjetaMazo}
            <View style={styles.zonaOrbes}>
              <Olas />
              {orbes}
            </View>
          </View>
        )}
        {deLaSemana.length > 0 ? (
          <View style={styles.seccion}>
            <TituloSeccion
              texto="Esta semana"
              tamano={17.5}
              derecha={
                <Pressable onPress={() => router.push('/buscar')} accessibilityRole="link">
                  <Text style={styles.enlace}>Ver todo →</Text>
                </Pressable>
              }
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filaSemana}
              style={styles.sangria}
            >
              {deLaSemana.map((evento, i) => (
                <TarjetaEvento
                  key={evento.id}
                  indice={i}
                  evento={evento}
                  mini
                  onPress={() => router.push(`/evento/${evento.id}`)}
                />
              ))}
            </ScrollView>
          </View>
        ) : null}
      </Screen>
    );
  }

  // Web: filtros a la izquierda, el mazo al centro y el mapa con lo que sigue a la derecha
  const conteo = (f: Filtro) =>
    f === 'recomendados' ? null : eventos.filter((e) => cumpleFiltro(e, f)).length;
  const filtros: { clave: Filtro; texto: string }[] = [
    { clave: 'recomendados', texto: 'Recomendados para ti' },
    { clave: 'hoy', texto: 'Hoy' },
    { clave: 'semana', texto: 'Esta semana' },
    { clave: 'finde', texto: 'Este finde' },
  ];

  return (
    <Screen
      tono="explorar"
      pestanas
      anchoMaximo={1440}
      estiloContenido={styles.contenidoWeb}
      burbujas={[
        { tamano: 44, x: '24%', y: 260 },
        { tamano: 150, x: '21%', y: 500 },
        { tamano: 30, x: '73%', y: 150 },
      ]}
    >
      <View style={styles.columnas}>
        <View style={[styles.panelIzq, vidrio]}>
          {filtros.map(({ clave, texto }) => {
            const activo = filtro === clave && !categoriaId;
            const n = conteo(clave);
            return (
              <Pressable
                key={clave}
                onPress={() => {
                  setFiltro(clave);
                  setIndice(0);
                  if (categoriaId) elegirCategoria(undefined);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: activo }}
                style={[
                  styles.filtro,
                  activo
                    ? [vertical('#D6F2A6', '#8EC94F'), styles.filtroActivo]
                    : styles.filtroNormal,
                ]}
              >
                {activo ? <Brillo /> : null}
                <Text style={[styles.textoFiltro, activo && { color: '#2E4A12' }]}>{texto}</Text>
                <View style={[styles.cuenta, activo && styles.cuentaActiva]}>
                  {n === null ? (
                    <Text style={styles.textoCuenta}>✦</Text>
                  ) : (
                    <Text style={styles.textoCuenta}>{n}</Text>
                  )}
                </View>
              </Pressable>
            );
          })}
          <View style={styles.mood}>
            <TituloSeccion texto="Tu mood" tamano={15} />
          </View>
          <View style={styles.gridMood}>{mosaicos.slice(0, 6)}</View>
          <Pressable onPress={() => router.push('/buscar')} accessibilityRole="link">
            <Text style={[styles.enlace, styles.centrado]}>
              Ver las {categorias.length || 15} categorías →
            </Text>
          </Pressable>
        </View>

        <View style={styles.centro}>
          <View style={[styles.saludo, styles.saludoWeb]}>
            <Bolita tamano={9} />
            <Text style={[styles.hola, styles.holaWeb]}>Hola, {nombre}</Text>
          </View>
          <Titulo
            texto="¿Qué hacemos"
            acento="hoy?"
            color="rojo"
            tamano={44}
            fluido={{ min: 30, max: 42 }}
            style={styles.centrado}
          />
          <Text style={[styles.subtituloWeb, styles.centrado]}>
            Suelta el celu un rato · pasa las tarjetas hasta encontrar tu plan
            {mazo.length ? ` · ${(indice % mazo.length) + 1} de ${mazo.length}` : ''}
          </Text>
          {aviso ? <Alerta mensaje={aviso} /> : null}
          {estadoMazo ?? (
            <>
              {tarjetaMazo}
              {orbes}
              <Text style={[styles.tip, styles.centrado]}>
                <Text style={styles.enlace} onPress={() => router.push('/buscar')}>
                  Ver lista
                </Text>
                {' · '}
                <Text style={styles.enlace} onPress={() => router.push('/buscar')}>
                  Ver en el mapa
                </Text>
              </Text>
            </>
          )}
        </View>

        <View style={styles.panelDer}>
          <View style={[styles.cajaDer, vidrio]}>
            <MapaDecorativo
              style={styles.mapaMini}
              costa={0.22}
              pines={
                actual
                  ? [
                      { x: 0.66, y: 0.45, categoria: actual.categoria.nombre },
                      ...siguientes
                        .slice(0, 1)
                        .map((e) => ({ x: 0.84, y: 0.7, categoria: e.categoria.nombre })),
                    ]
                  : []
              }
              yo={{ x: 0.42, y: 0.78 }}
            />
            <Button titulo="Cómo llegar" onPress={comoLlegar} deshabilitado={!actual} />
            {actual?.lugar.servicioTransporte || actual?.lugar.minutosAPie ? (
              <View style={[styles.linea, styles.centradoFila]}>
                <Icono nombre="walk" tamano={14} color="#7A6874" />
                <Text style={styles.metaWeb}>
                  {actual.lugar.minutosAPie ? `${actual.lugar.minutosAPie} min a pie` : ''}
                  {actual.lugar.paraderoCercano ? ` · ${actual.lugar.paraderoCercano}` : ''}
                  {actual.lugar.servicioTransporte ? ` · ${actual.lugar.servicioTransporte}` : ''}
                </Text>
              </View>
            ) : null}
          </View>
          {siguientes.length > 0 ? (
            <View style={[styles.cajaDer, vidrio]}>
              <TituloSeccion texto="Siguen en el mazo" tamano={16} />
              {siguientes.map((evento) => (
                <Pressable
                  key={evento.id}
                  onPress={() => router.push(`/evento/${evento.id}`)}
                  accessibilityRole="button"
                  style={styles.siguiente}
                >
                  <PortadaEvento
                    imagenUrl={evento.imagenUrl}
                    categoria={evento.categoria.nombre}
                    style={styles.fotoSiguiente}
                    tamanoIcono={20}
                  />
                  <View style={styles.flex}>
                    <Text style={styles.tituloSiguiente} numberOfLines={1}>
                      {evento.titulo}
                    </Text>
                    <Text style={styles.metaSiguiente}>
                      {horaCorta(evento.fechaInicio)} · Precio ref.{' '}
                      {precioReferencial(evento.precioReferencia)}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          ) : null}
          {deLaSemana.length > 0 ? (
            <View style={[styles.cajaDer, vidrio]}>
              <TituloSeccion texto="Esta semana" tamano={16} />
              <View style={styles.dosFotos}>
                {deLaSemana.slice(0, 2).map((evento) => (
                  <Pressable
                    key={evento.id}
                    onPress={() => router.push(`/evento/${evento.id}`)}
                    style={[styles.fotoGuardada, vidrio]}
                  >
                    <PortadaEvento
                      imagenUrl={evento.imagenUrl}
                      categoria={evento.categoria.nombre}
                      style={styles.imagenGuardada}
                    />
                    <Text style={styles.textoGuardada} numberOfLines={1}>
                      {evento.lugar.nombre}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Pressable onPress={() => router.push('/plan')} accessibilityRole="link">
                <Text style={styles.enlace}>Ver mi plan →</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  contenidoMovil: { paddingHorizontal: 18, paddingTop: 16, gap: 14 },
  sangria: { marginHorizontal: -18, flexGrow: 0 },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  saludo: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  hola: { fontFamily: fonts.bold, fontSize: 12.5, color: '#4E8A2A' },
  subtitulo: { fontFamily: fonts.semibold, fontSize: 12.5, color: '#7A6874', marginTop: 4 },
  filaMosaicos: { gap: 8, paddingHorizontal: 14, paddingVertical: 4 },
  detalleSeccion: {
    fontFamily: fonts.semibold,
    fontSize: 11.5,
    color: '#7A6874',
    marginLeft: 24,
    marginTop: 2,
  },
  mazo: { height: 262, marginHorizontal: 4 },
  mazoWeb: { height: 378, width: 560, alignSelf: 'center', marginHorizontal: 0, marginTop: 8 },
  atras: { position: 'absolute', top: 10, left: 8, right: 8, bottom: 0, borderRadius: 28 },
  carta: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 28,
    overflow: 'hidden',
  },
  fotoMazo: { height: 168 },
  fotoMazoWeb: { height: 250 },
  chipFoto: { position: 'absolute', left: 12, bottom: 12 },
  contadorMazo: {
    position: 'absolute',
    right: 16,
    top: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  textoContadorMazo: { fontFamily: fonts.extrabold, fontSize: 13, color: '#3A2E39' },
  cuerpoCarta: { paddingHorizontal: 15, paddingVertical: 12, gap: 4 },
  cuerpoCartaWeb: { paddingHorizontal: 20, paddingVertical: 14, gap: 6 },
  filaTitulo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tituloCarta: { fontFamily: fonts.extrabold, fontSize: 16, color: '#3A2E39', flexShrink: 1 },
  tituloCartaWeb: { fontSize: 20 },
  linea: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 5 },
  // Una línea por dato: el ícono siempre al lado del texto y lo largo se corta con …
  lineaWeb: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaCarta: { fontFamily: fonts.semibold, fontSize: 11, color: '#7A6874', lineHeight: 16 },
  metaWeb: { fontFamily: fonts.semibold, fontSize: 13, color: '#7A6874' },
  corazonCarta: { position: 'absolute', top: 12, right: 12 },
  zonaOrbes: { marginTop: 6 },
  olas: { position: 'absolute', left: -18, right: -18, top: -30 },
  orbes: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-start',
    gap: 24,
    marginTop: 14,
  },
  bajar: { marginTop: 4 },
  orbeAccion: { alignItems: 'center', gap: 5 },
  orbe: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    boxShadow: '0px 8px 16px rgba(0, 0, 0, 0.14), inset 0px -6px 10px rgba(0, 0, 0, 0.1)',
  },
  textoOrbe: { fontFamily: fonts.bold, fontSize: 11, color: '#7A6874' },
  seccion: { gap: 10 },
  filaSemana: { gap: 12, paddingHorizontal: 18, paddingVertical: 6 },
  enlace: { fontFamily: fonts.extrabold, fontSize: 12, color: '#4E8A2A' },
  estado: { minHeight: 240, justifyContent: 'center', gap: 14 },
  vacio: { alignItems: 'center', paddingHorizontal: 24 },
  tituloVacio: { fontFamily: fonts.extrabold, fontSize: 18, color: '#3A2E39' },
  textoVacio: { fontFamily: fonts.semibold, fontSize: 13, color: '#7A6874', textAlign: 'center' },
  contenidoWeb: { paddingHorizontal: 28, paddingBottom: 28 },
  columnas: { flexDirection: 'row', gap: 24, alignItems: 'flex-start' },
  panelIzq: { width: 270, borderRadius: 30, padding: 18, gap: 10 },
  filtro: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 18,
    overflow: 'hidden',
  },
  filtroNormal: {
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  filtroActivo: {
    borderWidth: 2,
    borderColor: '#FFFFFF',
    boxShadow: '0px 6px 14px rgba(124,191,69,0.3)',
  },
  textoFiltro: { fontFamily: fonts.bold, fontSize: 14, color: '#3A2E39' },
  cuenta: {
    minWidth: 30,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(238,233,236,0.9)',
    alignItems: 'center',
  },
  cuentaActiva: { backgroundColor: 'rgba(255,255,255,0.6)' },
  textoCuenta: { fontFamily: fonts.extrabold, fontSize: 11.5, color: '#3A2E39' },
  mood: { marginTop: 12 },
  gridMood: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  centrado: { textAlign: 'center' },
  centradoFila: { justifyContent: 'center' },
  centro: { flex: 1, alignItems: 'stretch', gap: 6, paddingTop: 4 },
  saludoWeb: { justifyContent: 'center' },
  holaWeb: { fontSize: 14 },
  subtituloWeb: { fontFamily: fonts.semibold, fontSize: 15, color: '#7A6874', marginBottom: 14 },
  tip: { fontFamily: fonts.semibold, fontSize: 13, color: '#7A6874', marginTop: 18 },
  panelDer: { width: 330, gap: 18 },
  cajaDer: { borderRadius: 30, padding: 16, gap: 12 },
  mapaMini: { height: 190, borderRadius: 22 },
  siguiente: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 8,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  fotoSiguiente: { width: 52, height: 52, borderRadius: 14 },
  tituloSiguiente: { fontFamily: fonts.extrabold, fontSize: 13.5, color: '#3A2E39' },
  metaSiguiente: { fontFamily: fonts.semibold, fontSize: 11.5, color: '#7A6874', marginTop: 2 },
  dosFotos: { flexDirection: 'row', gap: 10 },
  fotoGuardada: { flex: 1, borderRadius: 18, padding: 6, gap: 6, alignItems: 'center' },
  imagenGuardada: { width: '100%', height: 70, borderRadius: 12 },
  textoGuardada: { fontFamily: fonts.extrabold, fontSize: 12, color: '#3A2E39', paddingBottom: 4 },
});
