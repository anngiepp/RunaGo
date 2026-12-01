import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Alerta, Button, Card, Cargando, Input, Insignia, Screen } from '@/components';
import { useAuth } from '@/context/AuthContext';
import { useEsMovil } from '@/hooks/useEsMovil';
import { fechaCorta } from '@/lib/formato';
import {
  formatearNumeroTarjeta,
  formatearVence,
  precioPlan,
  validarTarjeta,
  type DatosTarjeta,
} from '@/lib/tarjeta';
import { cambiarPlan, obtenerMembresia } from '@/services/membresia';
import { colors, spacing, text } from '@/theme';
import type { Membresia, PlanMembresia } from '@/types';

const tarjetaVacia: DatosTarjeta = { nombre: '', numero: '', vence: '', cvc: '' };

function textoUso(membresia: Membresia, esOrganizador: boolean) {
  const { usados, limite } = membresia.uso;
  const que = esOrganizador ? 'eventos publicados este mes' : 'eventos en Mi plan';
  return limite === null ? `${usados} ${que} · sin límite` : `${usados} de ${limite} ${que}`;
}

export default function MembresiaScreen() {
  const { usuario } = useAuth();
  const esMovil = useEsMovil();
  const [membresia, setMembresia] = useState<Membresia>();
  const [error, setError] = useState('');
  const [elegido, setElegido] = useState<PlanMembresia>();
  const [tarjeta, setTarjeta] = useState(tarjetaVacia);
  const [erroresTarjeta, setErroresTarjeta] = useState<Partial<DatosTarjeta>>({});
  const [pagando, setPagando] = useState(false);
  const [errorPago, setErrorPago] = useState('');
  const [exito, setExito] = useState('');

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
    setTarjeta(tarjetaVacia);
    setErroresTarjeta({});
    setErrorPago('');
    setExito('');
  }

  function cambiarTarjeta(campo: keyof DatosTarjeta, valor: string) {
    setTarjeta((actual) => ({ ...actual, [campo]: valor }));
    setErroresTarjeta((actuales) => ({ ...actuales, [campo]: undefined }));
  }

  async function confirmar() {
    if (!elegido) return;
    setErrorPago('');
    const conPago = elegido.precio > 0;
    if (conPago) {
      const errores = validarTarjeta(tarjeta);
      setErroresTarjeta(errores);
      if (Object.keys(errores).length > 0) return;
    }
    setPagando(true);
    try {
      const resultado = await cambiarPlan(elegido.codigo, conPago ? tarjeta : undefined);
      setMembresia(resultado);
      setExito(
        resultado.pago
          ? `Listo, ahora tienes el plan ${elegido.nombre}. Registramos un pago de prueba por ${precioPlan(resultado.pago.monto)}.`
          : `Listo, volviste al plan ${elegido.nombre}.`,
      );
      setElegido(undefined);
      setTarjeta(tarjetaVacia);
    } catch (e) {
      setErrorPago(e instanceof Error ? e.message : 'No pudimos cambiar tu plan');
    } finally {
      setPagando(false);
    }
  }

  if (!membresia) {
    return (
      <Screen bordes={['bottom']}>
        <View style={styles.estado}>
          {error ? (
            <>
              <Alerta mensaje={error} />
              <Button titulo="Reintentar" variante="contorno" onPress={cargar} />
            </>
          ) : (
            <Cargando mensaje="Cargando tu membresía..." />
          )}
        </View>
      </Screen>
    );
  }

  const esOrganizador = usuario?.rol === 'ORGANIZADOR';

  return (
    <Screen anchoMaximo={esMovil ? undefined : 980} bordes={['bottom']}>
      <Card fondo="crema" style={styles.actual}>
        <Text style={text.etiqueta}>Tu plan actual</Text>
        <Text style={text.tituloMd}>{membresia.plan.nombre}</Text>
        <Text style={text.cuerpo}>{textoUso(membresia, esOrganizador)}</Text>
        {membresia.vence ? (
          <Text style={text.cuerpoSm}>Se renueva (de prueba) el {fechaCorta(membresia.vence)}</Text>
        ) : null}
      </Card>

      {exito ? (
        <View style={styles.exito}>
          <Alerta mensaje={exito} tipo="exito" />
          {router.canGoBack() ? (
            <Button titulo="Volver" variante="contorno" onPress={() => router.back()} />
          ) : null}
        </View>
      ) : null}

      <Text style={text.tituloMd}>Planes</Text>
      <View style={[styles.planes, !esMovil && styles.planesWeb]}>
        {membresia.planes.map((plan) => {
          const esActual = plan.codigo === membresia.plan.codigo;
          return (
            <Card
              key={plan.codigo}
              destacada={esActual}
              style={[styles.plan, !esMovil && styles.planWeb]}
            >
              <View style={styles.filaTitulo}>
                <Text style={text.subtitulo}>{plan.nombre}</Text>
                {esActual ? <Insignia texto="Actual" /> : null}
              </View>
              <Text style={text.tituloMd}>
                {precioPlan(plan.precio)}
                {plan.precio > 0 ? <Text style={text.cuerpoSm}> al mes</Text> : null}
              </Text>
              {plan.beneficios.map((beneficio) => (
                <View key={beneficio} style={styles.beneficio}>
                  <Ionicons name="checkmark-circle" size={18} color={colors.turquesa} />
                  <Text style={[text.cuerpo, styles.flex]}>{beneficio}</Text>
                </View>
              ))}
              <Button
                titulo={esActual ? 'Tu plan actual' : `Cambiar a ${plan.nombre}`}
                variante={esActual ? 'contorno' : plan.precio > 0 ? 'premium' : 'primario'}
                deshabilitado={esActual}
                onPress={() => elegir(plan)}
              />
            </Card>
          );
        })}
      </View>

      {elegido ? (
        <Card style={styles.pago}>
          {elegido.precio > 0 ? (
            <>
              <Text style={text.tituloMd}>Pago de prueba</Text>
              <View style={styles.aviso}>
                <Ionicons name="information-circle-outline" size={20} color={colors.turquesa} />
                <Text style={[text.cuerpo, styles.flex]}>
                  Pago de prueba, no se realiza ningún cobro. No guardamos los datos de la tarjeta.
                  Puedes usar 4242 4242 4242 4242.
                </Text>
              </View>
              <Input
                etiqueta="Nombre en la tarjeta"
                value={tarjeta.nombre}
                onChangeText={(valor) => cambiarTarjeta('nombre', valor)}
                placeholder="Ani Prueba"
                error={erroresTarjeta.nombre}
              />
              <Input
                etiqueta="Número de tarjeta"
                value={tarjeta.numero}
                onChangeText={(valor) => cambiarTarjeta('numero', formatearNumeroTarjeta(valor))}
                placeholder="4242 4242 4242 4242"
                keyboardType="number-pad"
                autoComplete="off"
                error={erroresTarjeta.numero}
              />
              <View style={styles.fila}>
                <View style={styles.flex}>
                  <Input
                    etiqueta="Vence (MM/AA)"
                    value={tarjeta.vence}
                    onChangeText={(valor) => cambiarTarjeta('vence', formatearVence(valor))}
                    placeholder="12/30"
                    keyboardType="number-pad"
                    autoComplete="off"
                    error={erroresTarjeta.vence}
                  />
                </View>
                <View style={styles.flex}>
                  <Input
                    etiqueta="CVC"
                    value={tarjeta.cvc}
                    onChangeText={(valor) =>
                      cambiarTarjeta('cvc', valor.replace(/\D/g, '').slice(0, 4))
                    }
                    placeholder="123"
                    keyboardType="number-pad"
                    autoComplete="off"
                    error={erroresTarjeta.cvc}
                  />
                </View>
              </View>
            </>
          ) : (
            <>
              <Text style={text.tituloMd}>¿Volver al plan Gratuito?</Text>
              <Text style={text.cuerpo}>
                Tu membresía actual se cancela y vuelves a los límites del plan Gratuito.
              </Text>
            </>
          )}
          {errorPago ? <Alerta mensaje={errorPago} /> : null}
          <View style={styles.acciones}>
            <Button titulo="Cancelar" variante="contorno" onPress={() => setElegido(undefined)} />
            <Button
              titulo={
                elegido.precio > 0
                  ? `Pagar ${precioPlan(elegido.precio)} (prueba)`
                  : 'Sí, cambiar a Gratuito'
              }
              variante={elegido.precio > 0 ? 'premium' : 'primario'}
              cargando={pagando}
              onPress={confirmar}
            />
          </View>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  estado: {
    minHeight: 240,
    justifyContent: 'center',
    gap: spacing.md,
  },
  actual: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  exito: {
    gap: spacing.sm,
  },
  planes: {
    gap: spacing.md,
  },
  planesWeb: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  plan: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  planWeb: {
    flex: 1,
  },
  filaTitulo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  beneficio: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  pago: {
    padding: spacing.md,
    gap: spacing.md,
  },
  aviso: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.turquesa,
    backgroundColor: colors.mentaSuave,
  },
  fila: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  flex: {
    flex: 1,
  },
  acciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
