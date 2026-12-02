import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  Alerta,
  Brillo,
  Button,
  CabeceraExplorador,
  Cargando,
  Icono,
  Insignia,
  Logo,
  NavOrganizador,
  Screen,
  Titulo,
} from '@/components';
import { Bolita } from '@/components/Titulo';
import { EtiquetaOrganizador } from '@/components/NavOrganizador';
import { AvatarManzana } from '@/components/AvatarManzana';
import { BurbujaSuelta } from '@/components/Fondo';
import { useAuth } from '@/context/AuthContext';
import { useEsMovil } from '@/hooks/useEsMovil';
import { diaYMes, fechaLarga } from '@/lib/formato';
import { volver } from '@/lib/navegacion';
import { precioPlan } from '@/lib/tarjeta';
import { cambiarPlan, obtenerMembresia } from '@/services/membresia';
import { fondoCss, fonts, vertical, vidrio, type NombreIcono } from '@/theme';
import type { Membresia, PlanMembresia } from '@/types';
import { TarjetaViva } from '@/components/Animaciones';

type Paso = 'planes' | 'pago' | 'listo';

// El pago es de prueba: se usa siempre la tarjeta de prueba 4242 (la API no cobra ni la guarda)
const TARJETA_PRUEBA = {
  numero: '4242 4242 4242 4242',
  vence: '12/30',
  cvc: '123',
};

const iconoPlan: Record<string, NombreIcono> = {
  GRATUITO: 'user',
  EXPLORADOR_PREMIUM: 'crown',
  ORGANIZADOR_BASICO: 'mega',
  ORGANIZADOR_PRO: 'crown',
};

// Lo que el plan no incluye, para comparar de un vistazo
const noIncluye: Record<string, string[]> = {
  GRATUITO: [],
  ORGANIZADOR_BASICO: ['Evento destacado en Explorar'],
};

function faltantes(codigo: string, esOrganizador: boolean) {
  if (codigo === 'GRATUITO')
    return esOrganizador
      ? ['Evento destacado en Explorar']
      : ['Recomendaciones personalizadas', 'Rutas guardadas sin límite'];
  return noIncluye[codigo] ?? [];
}

function renovacion() {
  const f = new Date();
  f.setMonth(f.getMonth() + 1);
  return f;
}

const degradadoPlan: Record<string, [string, string]> = {
  GRATUITO: ['#F2F5F7', '#CDD6DE'],
  EXPLORADOR_PREMIUM: ['#FFF1C4', '#F5C84A'],
  ORGANIZADOR_BASICO: ['#E3F1FB', '#8FC6EA'],
  ORGANIZADOR_PRO: ['#FFF1C4', '#F5C84A'],
};

function Beneficio({
  texto,
  incluido = true,
  grande = false,
}: {
  texto: string;
  incluido?: boolean;
  grande?: boolean;
}) {
  return (
    <View style={styles.beneficio}>
      <View
        style={[
          styles.marca,
          incluido ? vertical('#A8DC6C', '#5EA832') : styles.marcaNo,
          grande && styles.marcaGrande,
        ]}
      >
        <Icono
          nombre={incluido ? 'check' : 'x'}
          tamano={11}
          color={incluido ? '#FFFFFF' : '#A495A0'}
          grosor={3.2}
        />
      </View>
      <Text
        style={[
          styles.textoBeneficio,
          grande && styles.textoBeneficioGrande,
          !incluido && styles.textoNo,
        ]}
      >
        {texto}
      </Text>
    </View>
  );
}

function Corona({ codigo, tamano = 46 }: { codigo: string; tamano?: number }) {
  const [a, b] = degradadoPlan[codigo] ?? degradadoPlan.GRATUITO;
  return (
    <View
      style={[
        styles.corona,
        { width: tamano, height: tamano, borderRadius: tamano * 0.32 },
        vertical(a, b),
      ]}
    >
      <Brillo />
      <Icono
        nombre={iconoPlan[codigo] ?? 'crown'}
        tamano={tamano * 0.48}
        color={codigo === 'GRATUITO' ? '#3A2E39' : '#5A3D00'}
      />
    </View>
  );
}

export default function MembresiaScreen() {
  const { usuario } = useAuth();
  const esMovil = useEsMovil();
  const esOrganizador = usuario?.rol === 'ORGANIZADOR';
  const [membresia, setMembresia] = useState<Membresia>();
  const [anterior, setAnterior] = useState<PlanMembresia>();
  const [error, setError] = useState('');
  const [paso, setPaso] = useState<Paso>('planes');
  const [elegido, setElegido] = useState<PlanMembresia>();
  const [metodo, setMetodo] = useState<'tarjeta' | 'billetera'>('tarjeta');
  const [pagando, setPagando] = useState(false);
  const [errorPago, setErrorPago] = useState('');
  const [seleccion, setSeleccion] = useState<string>();

  const cargar = useCallback(() => {
    obtenerMembresia()
      .then((datos) => {
        setMembresia(datos);
        setError('');
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  function elegir(plan: PlanMembresia) {
    setElegido(plan);
    setErrorPago('');
    setPaso('pago');
  }

  async function confirmar() {
    if (!elegido || !membresia) return;
    setErrorPago('');
    setPagando(true);
    try {
      const tarjeta =
        elegido.precio > 0
          ? { nombre: usuario?.nombre ?? 'Prueba RunaGo', ...TARJETA_PRUEBA }
          : undefined;
      const resultado = await cambiarPlan(elegido.codigo, tarjeta);
      setAnterior(membresia.plan);
      setMembresia(resultado);
      setPaso('listo');
    } catch (e) {
      setErrorPago(e instanceof Error ? e.message : 'No pudimos cambiar tu plan');
    } finally {
      setPagando(false);
    }
  }

  const navegacion = esOrganizador ? (
    esMovil ? null : (
      <NavOrganizador activa="membresia" />
    )
  ) : (
    <CabeceraExplorador activa="perfil" movil={paso === 'planes'} />
  );
  const seleccionar = esOrganizador && esMovil; // en el celular el organizador elige el plan y confirma abajo
  const conBarraMovil = esMovil && !esOrganizador && paso === 'planes';

  if (!membresia) {
    return (
      <View style={styles.flex}>
        <Screen tono="dorado" pestanas={!esMovil}>
          <View style={styles.estado}>
            {error ? (
              <>
                <Alerta mensaje={error} />
                <Button
                  titulo="Reintentar"
                  variante="contorno"
                  iconoIzquierda="retry"
                  onPress={cargar}
                />
              </>
            ) : (
              <Cargando mensaje="Cargando tu membresía..." />
            )}
          </View>
        </Screen>
        {navegacion}
      </View>
    );
  }

  const actual = membresia.plan;
  const volverAtras = (
    <Pressable
      onPress={paso === 'pago' ? () => setPaso('planes') : volver}
      accessibilityRole="button"
      style={styles.volver}
    >
      {esMovil ? (
        <>
          <View style={[styles.redondo, vidrio]}>
            <Brillo redondo />
            <Icono nombre="back" tamano={19} color="#3A2E39" />
          </View>
          <Text style={styles.textoVolver}>
            {paso === 'pago' ? 'Membresía' : esOrganizador ? 'Mis eventos' : 'Perfil'}
          </Text>
        </>
      ) : (
        <Text style={styles.enlace}>
          ←{' '}
          {paso === 'pago'
            ? 'Volver a Membresía'
            : esOrganizador
              ? 'Volver a Mis eventos'
              : 'Volver a mi perfil'}
        </Text>
      )}
    </Pressable>
  );

  // Paso 3: el cambio de plan ya se hizo (celebración simple: burbujas, perlas y destellos)
  if (paso === 'listo') {
    const ahora = membresia.plan;
    const conPago = ahora.precio > 0;
    const celebracion = (
      <View style={[styles.celebracion, !esMovil && styles.celebracionWeb]}>
        <View
          style={[
            styles.brilloFondo,
            fondoCss(
              'radial-gradient(circle, rgba(255,236,170,0.85), rgba(214,242,166,0.5) 40%, rgba(255,255,255,0) 70%)',
            ),
          ]}
        />
        <BurbujaSuelta tamano={30} style={{ left: '12%', top: 20 }} />
        <BurbujaSuelta tamano={40} style={{ right: '10%', top: 50 }} />
        <BurbujaSuelta tamano={20} style={{ left: '22%', top: 150 }} />
        <View
          style={[
            styles.perla,
            { left: '30%', top: 0 },
            fondoCss('radial-gradient(circle at 35% 30%, #FFFFFF 0%, #FDE3EC 30%, #E8869F 85%)'),
          ]}
        />
        <View
          style={[
            styles.perla,
            { right: '22%', top: 160 },
            fondoCss('radial-gradient(circle at 35% 30%, #FFFFFF 0%, #C8F1EA 30%, #3FBFAE 85%)'),
          ]}
        />
        <Text style={[styles.destello, { left: '8%', top: 90 }]}>✦</Text>
        <Text style={[styles.destello, { right: '18%', top: 4, fontSize: 14 }]}>✦</Text>
        <Text style={[styles.destello, styles.destelloBlanco, { right: '6%', top: 120 }]}>✦</Text>
        <View
          style={[
            styles.check,
            fondoCss('radial-gradient(circle at 35% 28%, #FFFFFF, #D6F2A6 35%, #8EC94F 80%)'),
          ]}
        >
          <View style={styles.reflejoCheck} />
          <Icono nombre="check" tamano={52} color="#2E4A12" grosor={3} />
        </View>
      </View>
    );
    const contenido = (
      <>
        {esMovil ? (
          <View style={styles.centrado}>
            <Logo />
          </View>
        ) : null}
        {celebracion}
        <Titulo
          texto={conPago ? '¡Ya eres' : 'Volviste al plan'}
          acento={ahora.nombre}
          despues={conPago ? '!' : ''}
          color="dorado"
          tamano={esMovil ? 28 : 42}
          style={styles.centrado}
        />
        <Text style={[styles.textoListo, !esMovil && styles.textoListoWeb]}>
          {conPago
            ? esOrganizador
              ? 'Tu plan se actualizó. Ya puedes publicar más eventos este mes.'
              : 'Tu plan se actualizó. Desde ahora verás recomendaciones hechas para ti.'
            : 'Tu membresía se canceló y vuelves a los límites del plan Gratuito.'}
        </Text>
        <View style={[styles.resumenListo, vidrio]}>
          <View style={styles.cambio}>
            <Insignia texto={anterior?.nombre ?? 'Gratuito'} />
            <Icono nombre="arrow" tamano={18} color="#A495A0" grosor={2.4} />
            <Insignia texto={ahora.nombre} />
          </View>
          <View style={styles.filaResumen}>
            <Text style={styles.etiquetaResumen}>Monto</Text>
            <Text style={styles.valorResumen}>
              {precioPlan(ahora.precio)}
              {conPago ? ' / mes' : ''}
            </Text>
          </View>
          {conPago ? (
            <View style={styles.filaResumen}>
              <Text style={styles.etiquetaResumen}>Cobro real</Text>
              <Text style={[styles.valorResumen, styles.verde]}>S/ 0 · pago de prueba</Text>
            </View>
          ) : null}
          {membresia.vence ? (
            <View style={styles.filaResumen}>
              <Text style={styles.etiquetaResumen}>Próxima renovación</Text>
              <Text style={styles.valorResumen}>{fechaLarga(membresia.vence)}</Text>
            </View>
          ) : null}
        </View>
        <View style={[styles.botonesListo, !esMovil && styles.botonesListoWeb]}>
          {esOrganizador ? (
            <Button
              titulo="Ir a mis eventos"
              iconoIzquierda="cal"
              onPress={() => router.navigate('/panel')}
              style={!esMovil && styles.flexMas}
            />
          ) : (
            <Button
              titulo="Ver mis recomendaciones"
              iconoIzquierda="spark"
              onPress={() => router.navigate('/')}
              style={!esMovil && styles.flexMas}
            />
          )}
          {!esOrganizador ? (
            <Button
              titulo="Volver a mi perfil"
              variante="secundario"
              onPress={() => router.navigate('/perfil')}
              style={!esMovil && styles.flex}
            />
          ) : null}
        </View>
      </>
    );
    return (
      <View style={styles.flex}>
        <Screen
          tono="dorado"
          pestanas={!esMovil || conBarraMovil}
          anchoMaximo={esMovil ? undefined : 1440}
          estiloContenido={esMovil ? styles.contenidoListo : styles.contenidoListoWeb}
        >
          {esMovil ? contenido : <View style={[styles.cajaListo, vidrio]}>{contenido}</View>}
        </Screen>
        {navegacion}
      </View>
    );
  }

  // Paso 2: confirmar el pago de prueba (o la vuelta al plan Gratuito)
  if (paso === 'pago' && elegido) {
    const conPago = elegido.precio > 0;
    const subtotal = elegido.precio / 1.18;
    const resumen = (
      <View style={[styles.cajaPlan, esMovil ? vidrio : [styles.planDorado, styles.resumenWeb]]}>
        <View style={styles.filaPlan}>
          <Corona codigo={elegido.codigo} tamano={esMovil ? 42 : 50} />
          <View style={styles.flex}>
            <Text style={styles.nombrePlan}>{elegido.nombre} mensual</Text>
            <Text style={styles.detalle}>Se renueva el {diaYMes(renovacion())}</Text>
          </View>
          <Text style={styles.enlace} onPress={() => setPaso('planes')}>
            Cambiar
          </Text>
        </View>
        {!esMovil ? elegido.beneficios.map((b) => <Beneficio key={b} texto={b} />) : null}
        <View style={styles.filaResumen}>
          <Text style={styles.etiquetaResumen}>Subtotal</Text>
          <Text style={styles.valorResumen}>{precioPlan(Math.round(subtotal * 100) / 100)}</Text>
        </View>
        <View style={styles.filaResumen}>
          <Text style={styles.etiquetaResumen}>IGV (18%)</Text>
          <Text style={styles.valorResumen}>
            {precioPlan(Math.round((elegido.precio - subtotal) * 100) / 100)}
          </Text>
        </View>
        <View style={styles.total}>
          <Text style={styles.textoTotal}>Total</Text>
          <Text style={[styles.textoTotal, styles.montoTotal]}>{precioPlan(elegido.precio)}</Text>
        </View>
        {!esMovil ? (
          <>
            {errorPago ? <Alerta mensaje={errorPago} /> : null}
            <Button
              titulo="Confirmar pago de prueba"
              variante="premium"
              tamano="lg"
              cargando={pagando}
              onPress={confirmar}
            />
            <Text style={styles.notaCentro}>
              No se realiza ningún cobro · Al confirmar aceptas los Términos
            </Text>
          </>
        ) : null}
      </View>
    );
    const metodos = (
      <View style={[styles.gap, !esMovil && [vidrio, styles.cajaMetodos]]}>
        <View style={styles.filaSeccion}>
          <Bolita />
          <Text style={styles.seccion}>Método de pago</Text>
        </View>
        {(
          [
            {
              clave: 'tarjeta',
              titulo: 'Tarjeta de prueba',
              detalle: '•••• 4242 · simulada, no se usa una tarjeta real',
              icono: 'card',
              degradado: ['#8FB6F2', '#3F6FC4'],
            },
            {
              clave: 'billetera',
              titulo: 'Billetera digital',
              detalle: 'simulada',
              icono: 'smartphone',
              degradado: ['#C9ADF5', '#7350B8'],
            },
          ] as const
        ).map((m) => {
          const activo = metodo === m.clave;
          return (
            <Pressable
              key={m.clave}
              onPress={() => setMetodo(m.clave)}
              accessibilityRole="radio"
              accessibilityState={{ checked: activo }}
              style={[
                styles.metodo,
                activo && [vertical('#F8FDF0', '#ECF8DC'), styles.metodoActivo],
              ]}
            >
              <View style={[styles.iconoMetodo, vertical(m.degradado[0], m.degradado[1])]}>
                <Icono nombre={m.icono} tamano={17} color="#FFFFFF" />
              </View>
              <View style={styles.flex}>
                <Text style={styles.tituloMetodo}>{m.titulo}</Text>
                <Text style={styles.detalle}>
                  {esMovil && m.clave === 'tarjeta' ? '•••• 4242 · simulada' : m.detalle}
                </Text>
              </View>
              <View style={[styles.radio, activo && styles.radioActivo]} />
            </Pressable>
          );
        })}
      </View>
    );
    const avisoPrueba = (
      <View style={[styles.avisoPrueba, vertical('#FFF6DC', '#FFE7A8')]}>
        <View style={[styles.iconoAviso, vertical('#FFD76B', '#E6A21F')]}>
          <Icono nombre="info" tamano={17} color="#FFFFFF" grosor={2.6} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.tituloAviso}>Pago de prueba, no se realiza ningún cobro</Text>
          <Text style={styles.textoAviso}>Es una simulación para la demo de RunaGo.</Text>
        </View>
      </View>
    );

    if (!conPago) {
      return (
        <View style={styles.flex}>
          <Screen
            tono="dorado"
            pestanas={!esMovil || conBarraMovil}
            anchoMaximo={560}
            estiloContenido={esMovil ? styles.contenidoMovil : styles.contenidoAngosto}
          >
            {volverAtras}
            <Titulo
              texto="¿Volver al plan"
              acento="Gratuito"
              despues="?"
              color="dorado"
              tamano={esMovil ? 26 : 38}
            />
            <Text style={styles.subtitulo}>
              Tu membresía actual se cancela y vuelves a los límites del plan Gratuito. Tus
              favoritos y tu plan se quedan.
            </Text>
            {errorPago ? <Alerta mensaje={errorPago} /> : null}
            <Button titulo="Sí, cambiar a Gratuito" cargando={pagando} onPress={confirmar} />
            <Button titulo="Cancelar" variante="secundario" onPress={() => setPaso('planes')} />
          </Screen>
          {navegacion}
        </View>
      );
    }

    if (esMovil) {
      return (
        <View style={styles.flex}>
          <Screen tono="dorado" pestanas={conBarraMovil} estiloContenido={styles.contenidoMovil}>
            {volverAtras}
            <View>
              <Titulo texto="Confirma tu" acento="pago" color="dorado" tamano={27} />
              <Text style={styles.subtitulo}>Revisa tu pedido antes de cambiar de plan.</Text>
            </View>
            {avisoPrueba}
            {resumen}
            {metodos}
            <View style={styles.gapChico}>
              {elegido.beneficios.map((b) => (
                <Beneficio key={b} texto={b} />
              ))}
            </View>
            {errorPago ? <Alerta mensaje={errorPago} /> : null}
            <Button
              titulo={`Confirmar pago de prueba · ${precioPlan(elegido.precio)}`}
              variante="premium"
              tamano="lg"
              cargando={pagando}
              onPress={confirmar}
            />
            <Text style={styles.notaCentro}>Al confirmar aceptas los Términos de RunaGo.</Text>
          </Screen>
          {navegacion}
        </View>
      );
    }

    return (
      <View style={styles.flex}>
        <Screen tono="dorado" pestanas anchoMaximo={1200} estiloContenido={styles.contenidoWeb}>
          <View style={styles.filaMigas}>
            {volverAtras}
            <View style={styles.pasos}>
              <Text style={[styles.paso, styles.pasoListo]}>1 Plan</Text>
              <View style={[styles.lineaPaso, styles.lineaListo]} />
              <Text style={[styles.paso, styles.pasoActual]}>2 Pago</Text>
              <View style={styles.lineaPaso} />
              <Text style={styles.paso}>3 Listo</Text>
            </View>
          </View>
          <View style={styles.columnasPago}>
            <View style={styles.flex}>
              <Titulo texto="Confirma tu" acento="pago" color="dorado" tamano={44} />
              <Text style={styles.subtituloWeb}>Revisa tu pedido antes de cambiar de plan.</Text>
              {avisoPrueba}
              {metodos}
              <View style={styles.notas}>
                {[
                  ['Cancela cuando quieras', 'Sin permanencia ni letra chica.'],
                  ['Tus datos se quedan', 'Favoritos, plan y rutas siguen igual.'],
                  ['Solo para la demo', 'No pedimos ni guardamos tarjetas reales.'],
                ].map(([t, d]) => (
                  <View key={t} style={[styles.nota, vidrio]}>
                    <Text style={styles.tituloNota}>{t}</Text>
                    <Text style={styles.detalle}>{d}</Text>
                  </View>
                ))}
              </View>
            </View>
            {resumen}
          </View>
        </Screen>
        {navegacion}
      </View>
    );
  }

  // Paso 1: los planes
  const pagados = membresia.planes.filter((p) => p.precio > 0);
  const gratis = membresia.planes.find((p) => p.precio === 0);
  const { usados, limite } = membresia.uso;
  const titulo = esOrganizador
    ? {
        texto: 'Haz crecer tus',
        acento: 'eventos',
        sub: 'Publica más planes al mes y llega a más exploradores.',
      }
    : {
        texto: 'Hazte',
        acento: 'Premium',
        sub: 'Recibe planes elegidos según tus gustos y arma todos los que quieras.',
      };
  const uso =
    limite !== null
      ? esOrganizador
        ? `Usaste ${usados} de ${limite} eventos este mes.`
        : `Tienes ${usados} de ${limite} paradas en Mi plan.`
      : '';

  const elegidoMovil =
    membresia.planes.find((p) => p.codigo === seleccion) ??
    membresia.planes.find((p) => p.codigo !== actual.codigo && p.precio > 0);

  function tarjetaPlan(plan: PlanMembresia, i: number) {
    const esActual = plan.codigo === actual.codigo;
    const marcado = seleccionar && !esActual && elegidoMovil?.codigo === plan.codigo;
    const esDorado = plan.codigo === 'EXPLORADOR_PREMIUM' || plan.codigo === 'ORGANIZADOR_PRO';
    const esCielo = plan.codigo === 'ORGANIZADOR_BASICO';
    const cinta =
      plan.codigo === 'EXPLORADOR_PREMIUM'
        ? 'Recomendado'
        : plan.codigo === 'ORGANIZADOR_PRO'
          ? 'Más alcance'
          : null;
    const Caja = seleccionar && !esActual ? Pressable : View;
    return (
      <TarjetaViva key={plan.codigo} indice={i} style={!esMovil && styles.celdaPlan}>
      <Caja
        onPress={() => setSeleccion(plan.codigo)}
        accessibilityRole={seleccionar && !esActual ? 'radio' : undefined}
        accessibilityState={seleccionar ? { checked: marcado } : undefined}
        style={[
          styles.cajaPlan,
          esDorado ? styles.planDorado : vidrio,
          (seleccionar ? marcado : esCielo) && styles.planCielo,
          !esMovil && styles.planWeb,
          esMovil && i > 0 && styles.separado,
        ]}
      >
        {cinta && !esActual ? (
          <View style={[styles.cinta, vertical('#FFE08A', '#F2B632')]}>
            <Text style={styles.textoCinta}>{cinta}</Text>
          </View>
        ) : null}
        {esActual ? (
          <View style={styles.actual}>
            <Text style={styles.textoActual}>Tu plan actual</Text>
          </View>
        ) : null}
        {seleccionar && !esActual ? (
          <View style={[styles.radio, styles.radioPlan, marcado && styles.radioCielo]} />
        ) : null}
        <View style={esMovil || !esOrganizador ? styles.filaPlan : styles.gap}>
          <Corona codigo={plan.codigo} tamano={esMovil ? 44 : 56} />
          <View>
            <Text style={[styles.nombrePlan, !esMovil && styles.nombrePlanWeb]}>{plan.nombre}</Text>
            <Text style={[styles.precio, !esMovil && styles.precioWeb]}>
              {precioPlan(plan.precio)}
              {plan.precio > 0 ? <Text style={styles.porMes}> /mes</Text> : null}
            </Text>
          </View>
        </View>
        <View style={styles.gapChico}>
          {plan.beneficios.map((b) => (
            <Beneficio key={b} texto={b} grande={!esMovil} />
          ))}
          {faltantes(plan.codigo, esOrganizador).map((b) => (
            <Beneficio key={b} texto={b} incluido={false} grande={!esMovil} />
          ))}
        </View>
        <View style={styles.flexRelleno} />
        {seleccionar ? null : esActual ? (
          !esMovil ? (
            <Button titulo="Es tu plan actual" variante="secundario" deshabilitado />
          ) : null
        ) : (
          <Button
            titulo={
              plan.precio === 0
                ? 'Volver a Gratuito'
                : `${esOrganizador ? 'Elegir' : 'Mejorar a'} ${plan.nombre}`
            }
            variante={esDorado ? 'premium' : esCielo ? 'cielo' : 'secundario'}
            iconoIzquierda={esDorado ? 'crown' : undefined}
            onPress={() => elegir(plan)}
          />
        )}
        {esDorado && !esActual && (!esMovil || !seleccionar) ? (
          <Text style={styles.notaCentro}>Cancela cuando quieras · sin permanencia</Text>
        ) : null}
      </Caja>
      </TarjetaViva>
    );
  }

  const ordenados = esOrganizador ? membresia.planes : [...pagados, ...(gratis ? [gratis] : [])];

  return (
    <View style={styles.flex}>
      <Screen
        tono="dorado"
        pestanas={!esMovil || conBarraMovil}
        anchoMaximo={esMovil ? undefined : 1440}
        estiloContenido={
          esMovil
            ? [styles.contenidoMovil, seleccionar && styles.conPie]
            : [styles.contenidoWebCentro, esOrganizador && styles.arribaOrganizador]
        }
      >
        {seleccionar ? (
          <View style={styles.cabeceraOrganizador}>
            <EtiquetaOrganizador />
            <AvatarManzana tamano={48} onPress={() => router.navigate('/panel')} />
          </View>
        ) : esMovil || !esOrganizador ? (
          volverAtras
        ) : null}
        <View style={!esMovil && styles.centrado}>
          <Titulo
            texto={titulo.texto}
            acento={titulo.acento}
            color="dorado"
            tamano={esMovil ? 27 : 50}
            style={!esMovil && styles.textoCentro}
          />
          <Text style={[styles.subtitulo, !esMovil && styles.subtituloCentro]}>
            {titulo.sub} {uso}
          </Text>
        </View>
        <View
          style={
            esMovil
              ? styles.gap
              : [styles.filaPlanes, { maxWidth: ordenados.length > 2 ? 1040 : 860 }]
          }
        >
          {(esMovil ? ordenados : membresia.planes).map(tarjetaPlan)}
        </View>
        {!esMovil ? (
          <View style={[styles.filaPlanes, { maxWidth: ordenados.length > 2 ? 1040 : 860 }]}>
            {(esOrganizador
              ? [
                  [
                    '¿Qué pasa si llego al límite?',
                    'Tus eventos siguen publicados; solo podrás crear uno nuevo el próximo mes o al mejorar tu plan.',
                  ],
                  ['¿Puedo cambiar de plan?', 'Sí, cuando quieras desde Membresía.'],
                  [
                    '¿Cómo se paga?',
                    'En esta versión el pago es de prueba: no se realiza ningún cobro.',
                  ],
                ]
              : [
                  [
                    '¿Cómo se paga?',
                    'En esta versión el pago es de prueba: no se realiza ningún cobro.',
                  ],
                  [
                    '¿Puedo volver al Gratuito?',
                    'Sí, cuando quieras desde Membresía. Tus favoritos se quedan.',
                  ],
                  [
                    '¿Qué es “Para ti”?',
                    'Una lista de eventos elegidos según tus intereses y lo que guardas.',
                  ],
                ]
            ).map(([t, d]) => (
              <View key={t} style={[styles.nota, vidrio]}>
                <Text style={styles.tituloNota}>{t}</Text>
                <Text style={styles.detalle}>{d}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </Screen>
      {seleccionar ? (
        elegidoMovil ? (
          <View style={[styles.pie, vidrio]}>
            <Button
              titulo={`Elegir ${elegidoMovil.nombre} · ${precioPlan(elegidoMovil.precio)} al mes`}
              variante={elegidoMovil.codigo === 'ORGANIZADOR_PRO' ? 'premium' : 'cielo'}
              tamano="lg"
              onPress={() => elegir(elegidoMovil)}
            />
            <Text style={styles.notaCentro}>Pago de prueba · no se realiza ningún cobro</Text>
          </View>
        ) : null
      ) : (
        navegacion
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  flexMas: { flex: 1.3 },
  flexRelleno: { flexGrow: 1 },
  gap: { gap: 10 },
  gapChico: { gap: 6 },
  centrado: { alignItems: 'center', textAlign: 'center' },
  textoCentro: { textAlign: 'center' },
  estado: { minHeight: 260, justifyContent: 'center', gap: 14 },
  contenidoMovil: { paddingHorizontal: 18, paddingTop: 18, gap: 14 },
  contenidoAngosto: { paddingTop: 130, gap: 14 },
  contenidoWeb: { paddingHorizontal: 56, paddingBottom: 40, gap: 18 },
  contenidoWebCentro: {
    paddingHorizontal: 56,
    paddingBottom: 40,
    gap: 26,
    alignItems: 'center',
  },
  volver: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    alignSelf: 'flex-start',
  },
  redondo: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  textoVolver: { fontFamily: fonts.bold, fontSize: 13, color: '#7A6874' },
  enlace: { fontFamily: fonts.extrabold, fontSize: 13, color: '#4E8A2A' },
  subtitulo: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    lineHeight: 18,
    color: '#7A6874',
    marginTop: 5,
  },
  subtituloCentro: { fontSize: 16, textAlign: 'center', marginTop: 10 },
  subtituloWeb: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: '#7A6874',
    marginTop: 8,
    marginBottom: 18,
  },
  filaPlanes: {
    flexDirection: 'row',
    gap: 22,
    width: '100%',
    alignItems: 'stretch',
  },
  cajaPlan: { borderRadius: 26, padding: 16, gap: 10 },
  celdaPlan: { flex: 1, minWidth: 0 },
  planWeb: { flex: 1, borderRadius: 30, padding: 26, gap: 12 },
  planDorado: {
    ...vertical('rgba(255,252,240,0.98)', 'rgba(255,246,214,0.95)'),
    backgroundColor: '#FFF8E1',
    borderWidth: 2.5,
    borderColor: '#F5D27A',
    boxShadow: '0px 16px 34px rgba(220, 170, 50, 0.28)',
  },
  planCielo: {
    boxShadow: '0px 0px 0px 2.5px #4AA6DC, 0px 12px 24px rgba(80,130,180,0.2)',
  },
  separado: { marginTop: 4 },
  cinta: {
    position: 'absolute',
    right: 16,
    top: -13,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    boxShadow: '0px 4px 10px rgba(220,170,50,0.35)',
    zIndex: 2,
  },
  textoCinta: { fontFamily: fonts.extrabold, fontSize: 11, color: '#5A3D00' },
  actual: {
    position: 'absolute',
    right: 16,
    top: 16,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: '#EEF1F4',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    zIndex: 2,
  },
  textoActual: {
    fontFamily: fonts.extrabold,
    fontSize: 10.5,
    color: '#33475B',
  },
  conPie: { paddingBottom: 150 },
  arribaOrganizador: { paddingTop: 124 },
  cabeceraOrganizador: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  radioPlan: {
    position: 'absolute',
    right: 18,
    top: 22,
    zIndex: 2,
    backgroundColor: '#FFFFFF',
  },
  radioCielo: { borderWidth: 6, borderColor: '#2F86C2' },
  pie: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 18,
    gap: 8,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  filaSeccion: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  filaPlan: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  corona: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  nombrePlan: { fontFamily: fonts.extrabold, fontSize: 16, color: '#3A2E39' },
  nombrePlanWeb: { fontSize: 19 },
  precio: {
    fontFamily: fonts.extrabold,
    fontSize: 28,
    letterSpacing: -1,
    color: '#3A2E39',
  },
  precioWeb: { fontSize: 38 },
  porMes: {
    fontFamily: fonts.bold,
    fontSize: 13,
    letterSpacing: 0,
    color: '#7A6874',
  },
  beneficio: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  marca: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  marcaGrande: { width: 22, height: 22, borderRadius: 11 },
  marcaNo: { backgroundColor: '#E3DDE1' },
  textoBeneficio: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 12.5,
    color: '#3A2E39',
  },
  textoBeneficioGrande: { fontSize: 14 },
  textoNo: { color: '#A495A0' },
  notaCentro: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    color: '#7A6874',
    textAlign: 'center',
  },
  nota: {
    flex: 1,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 18,
    gap: 4,
  },
  tituloNota: { fontFamily: fonts.extrabold, fontSize: 14, color: '#3A2E39' },
  detalle: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 17,
    color: '#7A6874',
  },
  seccion: { fontFamily: fonts.extrabold, fontSize: 15, color: '#3A2E39' },
  avisoPrueba: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    boxShadow: '0px 6px 14px rgba(220,170,50,0.2)',
  },
  iconoAviso: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  tituloAviso: { fontFamily: fonts.extrabold, fontSize: 13, color: '#5A3D00' },
  textoAviso: { fontFamily: fonts.semibold, fontSize: 11.5, color: '#7A5A10' },
  filaResumen: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  etiquetaResumen: { fontFamily: fonts.bold, fontSize: 13, color: '#7A6874' },
  valorResumen: { fontFamily: fonts.extrabold, fontSize: 13, color: '#3A2E39' },
  verde: { color: '#4E8A2A' },
  total: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(190,150,60,0.3)',
  },
  textoTotal: { fontFamily: fonts.extrabold, fontSize: 15, color: '#3A2E39' },
  montoTotal: { fontSize: 24 },
  resumenWeb: {
    width: 420,
    padding: 26,
    gap: 10,
    alignSelf: 'flex-start',
    marginTop: 20,
  },
  cajaMetodos: { borderRadius: 26, padding: 20, marginTop: 18 },
  metodo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    padding: 13,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
  },
  metodoActivo: { boxShadow: '0px 0px 0px 2.5px #8EC94F' },
  iconoMetodo: {
    width: 44,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  tituloMetodo: {
    fontFamily: fonts.extrabold,
    fontSize: 13.5,
    color: '#3A2E39',
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#CBBCC4',
  },
  radioActivo: { borderWidth: 6, borderColor: '#6FB43A' },
  filaMigas: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pasos: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  paso: { fontFamily: fonts.extrabold, fontSize: 13, color: '#A495A0' },
  pasoListo: { color: '#4E8A2A' },
  pasoActual: { color: '#C98A12' },
  lineaPaso: { width: 40, height: 2, backgroundColor: '#E8DFE3' },
  lineaListo: { backgroundColor: '#B9DC8C' },
  columnasPago: {
    flexDirection: 'row',
    gap: 28,
    alignItems: 'flex-start',
    marginTop: 20,
  },
  notas: { flexDirection: 'row', gap: 12, marginTop: 16 },
  contenidoListo: {
    paddingHorizontal: 18,
    paddingTop: 30,
    paddingBottom: 30,
    gap: 14,
    flexGrow: 1,
  },
  contenidoListoWeb: {
    paddingTop: 140,
    paddingBottom: 60,
    alignItems: 'center',
  },
  cajaListo: {
    width: 560,
    borderRadius: 34,
    paddingVertical: 40,
    paddingHorizontal: 44,
    gap: 14,
    alignItems: 'stretch',
  },
  celebracion: { height: 230, alignItems: 'center', justifyContent: 'center' },
  celebracionWeb: { height: 190 },
  brilloFondo: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
  },
  perla: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  destello: {
    position: 'absolute',
    fontSize: 20,
    color: '#F2C94C',
    textShadowColor: 'rgba(255,220,120,0.9)',
    textShadowRadius: 10,
  },
  destelloBlanco: { color: '#FFFFFF', textShadowColor: '#C9F5EC' },
  check: {
    width: 110,
    height: 110,
    borderRadius: 55,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#FFFFFF',
    boxShadow: '0px 0px 0px 12px rgba(142,201,79,0.2), 0px 18px 30px rgba(110,180,60,0.35)',
    overflow: 'hidden',
  },
  reflejoCheck: {
    position: 'absolute',
    left: '20%',
    top: '10%',
    width: '45%',
    height: '28%',
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.7)',
    transform: [{ rotate: '-20deg' }],
  },
  textoListo: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    lineHeight: 20,
    color: '#7A6874',
    textAlign: 'center',
    marginHorizontal: 10,
  },
  textoListoWeb: { fontSize: 15 },
  resumenListo: { borderRadius: 22, padding: 16, gap: 4 },
  cambio: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 6,
  },
  botonesListo: { gap: 10, marginTop: 'auto' },
  botonesListoWeb: { flexDirection: 'row-reverse', marginTop: 10 },
});
