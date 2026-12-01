import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useEsMovil } from '@/hooks/useEsMovil';
import { esLimitePlan } from '@/lib/api';
import { distritosLima } from '@/lib/distritos';
import {
  aDatosEvento,
  validarEvento,
  type ErroresEvento,
  type ValoresEvento,
} from '@/lib/formularioEvento';
import { iconoDeInteres } from '@/lib/iconos';
import { listarCategorias } from '@/services/eventos';
import { colors, spacing, text } from '@/theme';
import type { Categoria, DatosEvento } from '@/types';
import { Alerta } from './Alerta';
import { AlertaLimite } from './AlertaLimite';
import { Button } from './Button';
import { Card } from './Card';
import { Checkbox } from './Checkbox';
import { Chip } from './Chip';
import { Input } from './Input';

type Props = {
  inicial: ValoresEvento;
  tituloBoton: string;
  onGuardar: (datos: DatosEvento) => Promise<void>;
};

function Grupo({
  titulo,
  error,
  children,
}: {
  titulo: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.grupo}>
      <Text style={text.etiqueta}>{titulo}</Text>
      {children}
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export function FormularioEvento({ inicial, tituloBoton, onGuardar }: Props) {
  const esMovil = useEsMovil();
  const [valores, setValores] = useState(inicial);
  const [errores, setErrores] = useState<ErroresEvento>({});
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [limite, setLimite] = useState(false);

  useEffect(() => {
    listarCategorias()
      .then(setCategorias)
      .catch(() => setError('No pudimos cargar las categorías. Recarga la página.'));
  }, []);

  function cambiar<K extends keyof ValoresEvento>(campo: K, valor: ValoresEvento[K]) {
    setValores((actuales) => ({ ...actuales, [campo]: valor }));
    setErrores((actuales) => ({ ...actuales, [campo]: undefined }));
  }

  // Al elegir el distrito se llena su ubicación aproximada (se puede ajustar)
  function elegirDistrito(nombre: string) {
    const distrito = distritosLima.find((opcion) => opcion.nombre === nombre);
    setValores((actuales) => ({
      ...actuales,
      distrito: nombre,
      ...(distrito && {
        latitud: String(distrito.latitud),
        longitud: String(distrito.longitud),
      }),
    }));
    setErrores((actuales) => ({
      ...actuales,
      distrito: undefined,
      latitud: undefined,
      longitud: undefined,
    }));
  }

  async function guardar() {
    setError('');
    setLimite(false);
    const encontrados = validarEvento(valores);
    setErrores(encontrados);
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
  if (valores.distrito && !distritos.includes(valores.distrito))
    distritos.unshift(valores.distrito);

  return (
    <View style={styles.formulario}>
      <Card style={styles.tarjeta}>
        <Text style={text.tituloMd}>El evento</Text>
        <Input
          etiqueta="Título"
          value={valores.titulo}
          onChangeText={(valor) => cambiar('titulo', valor)}
          placeholder="Jam de jazz en el parque"
          error={errores.titulo}
        />
        <Input
          etiqueta="Descripción"
          value={valores.descripcion}
          onChangeText={(valor) => cambiar('descripcion', valor)}
          placeholder="¿Qué va a pasar? ¿Para quién es?"
          multiline
          numberOfLines={4}
          style={styles.multilinea}
          error={errores.descripcion}
        />
        <Grupo titulo="Categoría" error={errores.categoriaId}>
          <View style={styles.chips}>
            {categorias.map((categoria) => (
              <Chip
                key={categoria.id}
                etiqueta={categoria.nombre}
                icono={iconoDeInteres(categoria.nombre)}
                seleccionado={categoria.id === valores.categoriaId}
                onPress={() => cambiar('categoriaId', categoria.id)}
              />
            ))}
          </View>
        </Grupo>
      </Card>

      <Card style={styles.tarjeta}>
        <Text style={text.tituloMd}>Fecha y precio</Text>
        <View style={[styles.fila, esMovil && styles.columna]}>
          <View style={styles.campo}>
            <Input
              etiqueta="Fecha (AAAA-MM-DD)"
              value={valores.fecha}
              onChangeText={(valor) => cambiar('fecha', valor.trim())}
              placeholder="2026-12-05"
              error={errores.fecha}
            />
          </View>
          <View style={styles.campo}>
            <Input
              etiqueta="Hora de inicio"
              value={valores.hora}
              onChangeText={(valor) => cambiar('hora', valor.trim())}
              placeholder="19:30"
              error={errores.hora}
            />
          </View>
          <View style={styles.campo}>
            <Input
              etiqueta="Hora de fin (opcional)"
              value={valores.horaFin}
              onChangeText={(valor) => cambiar('horaFin', valor)}
              placeholder="22:00"
              error={errores.horaFin}
            />
          </View>
        </View>
        <Checkbox
          etiqueta="Gratis"
          marcado={valores.gratis}
          onCambiar={(marcado) => cambiar('gratis', marcado)}
        />
        {!valores.gratis ? (
          <Input
            etiqueta="Precio referencial (S/)"
            value={valores.precio}
            onChangeText={(valor) => cambiar('precio', valor)}
            placeholder="25"
            keyboardType="decimal-pad"
            error={errores.precio}
          />
        ) : null}
        <Input
          etiqueta="Imagen (URL, opcional)"
          value={valores.imagenUrl}
          onChangeText={(valor) => cambiar('imagenUrl', valor)}
          placeholder="https://..."
          autoCapitalize="none"
          error={errores.imagenUrl}
        />
      </Card>

      <Card style={styles.tarjeta}>
        <Text style={text.tituloMd}>Dónde</Text>
        <Input
          etiqueta="Nombre del lugar"
          value={valores.lugar}
          onChangeText={(valor) => cambiar('lugar', valor)}
          placeholder="Parque Kennedy"
          error={errores.lugar}
        />
        <Input
          etiqueta="Dirección"
          value={valores.direccion}
          onChangeText={(valor) => cambiar('direccion', valor)}
          placeholder="Av. Larco 100"
          error={errores.direccion}
        />
        <Grupo titulo="Distrito" error={errores.distrito}>
          <ScrollView
            horizontal={esMovil}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={esMovil ? styles.chipsFila : styles.chips}
          >
            {distritos.map((nombre) => (
              <Chip
                key={nombre}
                etiqueta={nombre}
                seleccionado={nombre === valores.distrito}
                onPress={() => elegirDistrito(nombre)}
              />
            ))}
          </ScrollView>
        </Grupo>
        <Text style={text.cuerpoSm}>
          Al elegir el distrito llenamos su ubicación aproximada. Si conoces el punto exacto,
          cámbiala.
        </Text>
        <View style={[styles.fila, esMovil && styles.columna]}>
          <View style={styles.campo}>
            <Input
              etiqueta="Latitud"
              value={valores.latitud}
              onChangeText={(valor) => cambiar('latitud', valor)}
              placeholder="-12.1211"
              keyboardType="numbers-and-punctuation"
              error={errores.latitud}
            />
          </View>
          <View style={styles.campo}>
            <Input
              etiqueta="Longitud"
              value={valores.longitud}
              onChangeText={(valor) => cambiar('longitud', valor)}
              placeholder="-77.0297"
              keyboardType="numbers-and-punctuation"
              error={errores.longitud}
            />
          </View>
        </View>
      </Card>

      {error ? limite ? <AlertaLimite mensaje={error} /> : <Alerta mensaje={error} /> : null}
      <Button titulo={tituloBoton} onPress={guardar} cargando={guardando} />
    </View>
  );
}

const styles = StyleSheet.create({
  formulario: {
    gap: spacing.md,
  },
  tarjeta: {
    padding: spacing.md,
    gap: spacing.md,
  },
  grupo: {
    gap: spacing.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chipsFila: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  fila: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  columna: {
    flexDirection: 'column',
  },
  campo: {
    flex: 1,
  },
  multilinea: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  error: {
    ...text.cuerpoSm,
    color: colors.error,
  },
});
