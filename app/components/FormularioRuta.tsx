import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useEsMovil } from '@/hooks/useEsMovil';
import { fechaCorta, horaCorta } from '@/lib/formato';
import { separarFechaLima } from '@/lib/formularioEvento';
import { volverAMisRutas } from '@/lib/navegacion';
import { esLimitePlan } from '@/lib/api';
import { listarMisEventos, sugerirRutas } from '@/services/organizador';
import { fonts, vertical, vidrio } from '@/theme';
import type {
  DatosRuta,
  EventoOrganizador,
  MiRutaEditable,
  SugerenciaRuta,
  TipoRuta,
} from '@/types';
import { Alerta } from './Alerta';
import { Brillo } from './Brillo';
import { Button } from './Button';
import { Cargando } from './Cargando';
import { Icono } from './Icono';
import { Input } from './Input';
import { PortadaEvento } from './PortadaEvento';
import { TarjetaRuta } from './TarjetaRuta';
import { Bolita, Titulo } from './Titulo';

const MAXIMO_EVENTOS = 4;
const DIA_MS = 24 * 60 * 60 * 1000;

type Props = {
  inicial?: MiRutaEditable;
  tituloBoton: string;
  onGuardar: (datos: DatosRuta) => Promise<void>;
};

// Igual que en la API: un día si todo cae el mismo día, semana si entra en 7 días
function tipoDeRuta(fechas: string[]): TipoRuta | 'FUERA' {
  const dias = fechas.map((fecha) => Date.parse(separarFechaLima(fecha).fecha));
  const extension = (Math.max(...dias) - Math.min(...dias)) / DIA_MS + 1;
  if (extension === 1) return 'UN_DIA';
  return extension <= 7 ? 'SEMANA' : 'FUERA';
}

function contarDias(fechas: string[]) {
  return new Set(fechas.map((fecha) => separarFechaLima(fecha).fecha)).size;
}

function Seccion({ titulo }: { titulo: string }) {
  return (
    <View style={styles.seccion}>
      <Bolita />
      <Text style={styles.tituloSeccion}>{titulo}</Text>
    </View>
  );
}

export function FormularioRuta({ inicial, tituloBoton, onGuardar }: Props) {
  const esMovil = useEsMovil();
  const [nombre, setNombre] = useState(inicial?.nombre ?? '');
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? '');
  const [elegidos, setElegidos] = useState<number[]>(inicial?.eventos.map((e) => e.id) ?? []);
  const [eventos, setEventos] = useState<EventoOrganizador[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [errores, setErrores] = useState<{ nombre?: string; descripcion?: string }>({});
  const [guardando, setGuardando] = useState(false);
  const [sugerencias, setSugerencias] = useState<SugerenciaRuta[]>();
  const [indice, setIndice] = useState(0);
  const [pensando, setPensando] = useState(false);
  const [errorSugerencia, setErrorSugerencia] = useState('');
  const [sinPlan, setSinPlan] = useState(false);

  useEffect(() => {
    listarMisEventos()
      .then((lista) => {
        const ahora = Date.now();
        // Solo se pueden usar eventos publicados que todavía no terminan
        const disponibles = lista.filter(
          (e) => e.estado === 'PUBLICADO' && Date.parse(e.fechaFin ?? e.fechaInicio) >= ahora,
        );
        setEventos(disponibles.sort((a, b) => a.fechaInicio.localeCompare(b.fechaInicio)));
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setCargando(false));
  }, []);

  // Eventos de la ruta que no están en la lista (por ejemplo, de otro organizador en las del seed)
  const extras = (inicial?.eventos ?? []).filter(
    (e) => !eventos.some((propio) => propio.id === e.id),
  );
  const seleccion = eventos
    .filter((e) => elegidos.includes(e.id))
    .map((e) => ({ id: e.id, fechaInicio: e.fechaInicio }))
    .concat(extras.filter((e) => elegidos.includes(e.id)))
    .sort((a, b) => a.fechaInicio.localeCompare(b.fechaInicio));
  const fechas = seleccion.map((e) => e.fechaInicio);
  const tipo = seleccion.length > 0 ? tipoDeRuta(fechas) : null;
  const lleno = elegidos.length >= MAXIMO_EVENTOS;

  function alternar(id: number) {
    setError('');
    setElegidos((actuales) =>
      actuales.includes(id)
        ? actuales.filter((otro) => otro !== id)
        : actuales.length < MAXIMO_EVENTOS
          ? [...actuales, id]
          : actuales,
    );
  }

  function usar(sugerencia: SugerenciaRuta) {
    setNombre(sugerencia.nombre);
    setDescripcion(sugerencia.descripcion);
    setElegidos(sugerencia.eventoIds);
    setErrores({});
    setError('');
  }

  // La primera vez pide las sugerencias; después pasa a la siguiente
  async function sugerir() {
    setErrorSugerencia('');
    if (sugerencias && sugerencias.length > 0) {
      const siguiente = (indice + 1) % sugerencias.length;
      setIndice(siguiente);
      usar(sugerencias[siguiente]);
      return;
    }
    setPensando(true);
    try {
      const lista = await sugerirRutas();
      setSugerencias(lista);
      setIndice(0);
      if (lista[0]) usar(lista[0]);
    } catch (e) {
      setSinPlan(esLimitePlan(e));
      setErrorSugerencia(e instanceof Error ? e.message : 'No pudimos armar una sugerencia');
    } finally {
      setPensando(false);
    }
  }

  const actual = sugerencias?.[indice];
  // Antes de pedirlas se muestra "Sugerir"; después, "Otra" solo si hay más de una
  const hayOtra = !sinPlan && (!sugerencias || sugerencias.length > 1);
  const asistente = (
    <View style={[styles.asistente, vertical('#F7F1FF', '#ECE0FF')]}>
      <View style={styles.filaAsistente}>
        <View style={[styles.orbe, vertical('#EFE6FD', '#B994F2')]}>
          <Brillo redondo />
          <Icono nombre="spark" tamano={18} color="#3A2E39" grosor={2.3} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.tituloAsistente}>¿Te ayudamos a armarla?</Text>
          <Text style={styles.textoAsistente}>
            Juntamos tus eventos que tienen más en común (categoría, hashtags, distrito y fecha) y
            te proponemos nombre y descripción. Incluido en los planes Básico y Pro.
          </Text>
        </View>
      </View>
      {actual ? (
        <View style={styles.motivoSugerencia}>
          <Icono nombre="check" tamano={14} color="#4B2F86" />
          <Text style={styles.textoMotivo}>
            Comparten: {actual.motivo}
            {sugerencias && sugerencias.length > 1
              ? ` · ${indice + 1} de ${sugerencias.length}`
              : ''}
          </Text>
        </View>
      ) : null}
      {sugerencias && sugerencias.length === 0 ? (
        <Text style={styles.textoAsistente}>
          Por ahora tus eventos no tienen suficiente en común en una misma semana. Publica más o
          arma la ruta a mano.
        </Text>
      ) : null}
      {sinPlan ? (
        <>
          <Alerta tipo="aviso" mensaje={errorSugerencia} />
          <Button
            titulo="Ver planes"
            iconoIzquierda="crown"
            tamano="sm"
            onPress={() => router.push('/membresia')}
            style={styles.alInicio}
          />
        </>
      ) : errorSugerencia ? (
        <Alerta mensaje={errorSugerencia} />
      ) : null}
      {hayOtra ? (
        <Button
          titulo={actual ? 'Otra sugerencia' : 'Sugerir una ruta'}
          variante={actual ? 'secundario' : 'primario'}
          iconoIzquierda="spark"
          tamano="sm"
          cargando={pensando}
          onPress={sugerir}
          style={styles.alInicio}
        />
      ) : null}
    </View>
  );

  async function guardar() {
    const nuevos: typeof errores = {};
    if (nombre.trim().length < 3) nuevos.nombre = 'Escribe un nombre de al menos 3 letras';
    if (descripcion.trim().length < 10)
      nuevos.descripcion = 'Cuenta un poco más (al menos 10 caracteres)';
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) return;
    if (elegidos.length < 2) {
      setError('Elige al menos 2 eventos para la ruta');
      return;
    }
    if (tipo === 'FUERA') {
      setError('Los eventos de la ruta deben caer en 7 días o menos');
      return;
    }

    setGuardando(true);
    setError('');
    try {
      await onGuardar({
        nombre: nombre.trim(),
        descripcion: descripcion.trim(),
        eventoIds: seleccion.map((e) => e.id),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos guardar la ruta');
      setGuardando(false);
    }
  }

  const datos = (
    <View style={[styles.tarjeta, vidrio]}>
      {asistente}
      <Seccion titulo="La ruta" />
      <Input
        etiqueta="Nombre"
        icono="route"
        colorIcono="#7350B8"
        value={nombre}
        onChangeText={(valor) => setNombre(valor.slice(0, 60))}
        placeholder="Noche de rock en Barranco"
        error={errores.nombre}
      />
      <Input
        etiqueta="Descripción"
        value={descripcion}
        onChangeText={(valor) => setDescripcion(valor.slice(0, 200))}
        placeholder="¿Qué van a vivir? ¿Para quién es?"
        multiline
        numberOfLines={3}
        style={styles.multilinea}
        error={errores.descripcion}
      />

      <Seccion titulo={`Tus eventos (${elegidos.length} de ${MAXIMO_EVENTOS})`} />
      <Text style={styles.ayuda}>
        Elige de 2 a 4 eventos publicados. Se recorren en orden de fecha y deben caer en 7 días o
        menos.
      </Text>
      {cargando ? <Cargando mensaje="Cargando tus eventos..." /> : null}
      {!cargando && eventos.length === 0 && extras.length === 0 ? (
        <Alerta tipo="aviso" mensaje="Publica al menos 2 eventos próximos para armar una ruta." />
      ) : null}
      <View style={styles.lista}>
        {[...eventos, ...extras].map((evento) => {
          const marcado = elegidos.includes(evento.id);
          const orden = seleccion.findIndex((e) => e.id === evento.id) + 1;
          const completo = eventos.find((e) => e.id === evento.id);
          return (
            <Pressable
              key={evento.id}
              onPress={() => alternar(evento.id)}
              disabled={!marcado && lleno}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: marcado }}
              style={[
                styles.evento,
                marcado && styles.eventoElegido,
                !marcado && lleno && styles.apagado,
              ]}
            >
              <View
                style={[
                  styles.numero,
                  marcado ? vertical('#EFE6FD', '#C9ADF5') : styles.numeroVacio,
                ]}
              >
                {marcado ? <Text style={styles.textoNumero}>{orden}</Text> : null}
              </View>
              {completo ? (
                <PortadaEvento
                  imagenUrl={completo.imagenUrl}
                  categoria={completo.categoria.nombre}
                  style={styles.foto}
                  tamanoIcono={18}
                />
              ) : null}
              <View style={styles.flex}>
                <Text style={styles.tituloEvento} numberOfLines={1}>
                  {evento.titulo}
                </Text>
                <Text style={styles.detalle}>
                  {fechaCorta(evento.fechaInicio)} · {horaCorta(evento.fechaInicio)}
                  {completo ? ` · ${completo.lugar.distrito}` : ''}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  const elegidosCompletos = seleccion
    .map((s) => eventos.find((e) => e.id === s.id))
    .filter((e): e is EventoOrganizador => Boolean(e));

  const resumen = (
    <View style={[styles.tarjeta, vidrio]}>
      <Seccion titulo="Así la verán" />
      {elegidosCompletos.length > 0 && tipo && tipo !== 'FUERA' ? (
        <TarjetaRuta
          nombre={nombre.trim() || 'Tu ruta'}
          subtitulo={descripcion.trim()}
          creadaPor="ti"
          deOrganizador
          paradas={elegidosCompletos.map((e) => ({
            id: e.id,
            titulo: e.titulo,
            fechaInicio: e.fechaInicio,
            distrito: e.lugar.distrito,
            categoria: e.categoria,
            imagenUrl: e.imagenUrl,
          }))}
          totalEventos={seleccion.length}
          tipo={tipo}
          dias={contarDias(fechas)}
          onPress={() => {}}
        />
      ) : (
        <Text style={styles.ayuda}>Elige eventos para ver cómo queda tu ruta.</Text>
      )}
      {tipo === 'FUERA' ? (
        <Alerta mensaje="Esos eventos están a más de 7 días entre sí. Elige otros más cercanos." />
      ) : tipo ? (
        <View style={styles.tipo}>
          <Icono nombre={tipo === 'UN_DIA' ? 'sun' : 'week'} tamano={16} color="#4B2F86" />
          <Text style={styles.textoTipo}>
            {tipo === 'UN_DIA'
              ? 'Saldrá en las rutas "Para un día"'
              : `Saldrá en las rutas "Para la semana" (${contarDias(fechas)} días)`}
          </Text>
        </View>
      ) : null}
      {error ? <Alerta mensaje={error} /> : null}
      <Button titulo={tituloBoton} iconoIzquierda="route" cargando={guardando} onPress={guardar} />
      <Button titulo="Cancelar" variante="secundario" onPress={volverAMisRutas} />
    </View>
  );

  return (
    <View style={styles.contenido}>
      <View style={styles.encabezado}>
        <Text style={styles.volver} onPress={volverAMisRutas}>
          ← Volver a Mis rutas
        </Text>
        <Titulo
          texto={inicial ? 'Edita tu' : 'Crea tu'}
          acento="ruta"
          color="lila"
          tamano={esMovil ? 28 : 44}
        />
      </View>
      {esMovil ? (
        <>
          {datos}
          {resumen}
        </>
      ) : (
        <View style={styles.columnas}>
          <View style={styles.principal}>{datos}</View>
          <View style={styles.lateral}>{resumen}</View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  contenido: { gap: 18 },
  encabezado: { gap: 4 },
  volver: { fontFamily: fonts.extrabold, fontSize: 13, color: '#4E8A2A' },
  columnas: { flexDirection: 'row', alignItems: 'flex-start', gap: 24 },
  principal: { flex: 1.5, minWidth: 0 },
  lateral: { width: 370 },
  tarjeta: { borderRadius: 30, padding: 24, gap: 16 },
  asistente: { gap: 12, padding: 16, borderRadius: 22, borderWidth: 2, borderColor: '#FFFFFF' },
  filaAsistente: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  orbe: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  tituloAsistente: { fontFamily: fonts.extrabold, fontSize: 14.5, color: '#3A2E39' },
  textoAsistente: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 18, color: '#6A5A78' },
  motivoSugerencia: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.8)',
  },
  textoMotivo: { flex: 1, fontFamily: fonts.bold, fontSize: 12.5, color: '#4B2F86' },
  alInicio: { alignSelf: 'flex-start' },
  seccion: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tituloSeccion: { fontFamily: fonts.extrabold, fontSize: 16, color: '#3A2E39' },
  ayuda: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 18, color: '#7A6874' },
  multilinea: {
    minHeight: 80,
    paddingTop: 14,
    paddingBottom: 14,
    lineHeight: 21,
    textAlignVertical: 'top',
  },
  lista: { gap: 10 },
  evento: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.75)',
  },
  eventoElegido: { borderColor: '#C9ADF5', backgroundColor: '#FAF6FF' },
  apagado: { opacity: 0.5 },
  numero: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  numeroVacio: { backgroundColor: '#F1ECEF', borderColor: '#DCD3D9' },
  textoNumero: { fontFamily: fonts.extrabold, fontSize: 13, color: '#4B2F86' },
  foto: { width: 46, height: 46, borderRadius: 12 },
  tituloEvento: { fontFamily: fonts.extrabold, fontSize: 14, color: '#3A2E39' },
  detalle: { fontFamily: fonts.semibold, fontSize: 12, color: '#7A6874', marginTop: 2 },
  tipo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 16,
    backgroundColor: '#F3ECFF',
  },
  textoTipo: { flex: 1, fontFamily: fonts.bold, fontSize: 12.5, color: '#4B2F86' },
});
