import { ComponentProps, ReactNode, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useEsMovil } from '@/hooks/useEsMovil';
import { colors, fonts, radius, shadows, spacing, text } from '@/theme';

type Props = TextInputProps & {
  etiqueta: string;
  error?: string;
  ayuda?: string;
  invalido?: boolean;
  icono?: ComponentProps<typeof Ionicons>['name'];
  contrasena?: boolean;
  extraEtiqueta?: ReactNode;
  etiquetaNormal?: boolean;
  relleno?: 'blanco' | 'suave';
  sinEtiqueta?: boolean; // la etiqueta no se ve, pero sigue para lectores de pantalla
};

export function Input({
  etiqueta,
  error,
  ayuda,
  invalido,
  icono,
  contrasena = false,
  extraEtiqueta,
  // Ya no cambia nada: todas las etiquetas usan el estilo normal de las vistas
  etiquetaNormal: _etiquetaNormal,
  relleno = 'blanco',
  sinEtiqueta = false,
  style,
  onFocus,
  onBlur,
  ...props
}: Props) {
  const esMovil = useEsMovil();
  const [enfocado, setEnfocado] = useState(false);
  const [oculta, setOculta] = useState(true);
  const conError = Boolean(error) || invalido;

  return (
    <View style={styles.contenedor}>
      {sinEtiqueta ? null : (
        <View style={styles.filaEtiqueta}>
          <Text style={styles.etiquetaNormal}>{etiqueta}</Text>
          {extraEtiqueta}
        </View>
      )}
      <View
        style={[
          styles.campo,
          !esMovil && styles.campoWeb,
          relleno === 'suave' && styles.suave,
          shadows.suave,
          enfocado && styles.enfocado,
          enfocado && shadows.halo,
          conError && styles.conError,
        ]}
      >
        {icono ? <Ionicons name={icono} size={18} color={colors.textoSuave} /> : null}
        <TextInput
          {...props}
          accessibilityLabel={etiqueta}
          placeholderTextColor={colors.textoSuave}
          secureTextEntry={contrasena && oculta}
          onFocus={(e) => {
            setEnfocado(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setEnfocado(false);
            onBlur?.(e);
          }}
          style={[styles.input, !esMovil && styles.inputWeb, style]}
        />
        {contrasena ? (
          <Pressable
            onPress={() => setOculta(!oculta)}
            accessibilityRole="button"
            accessibilityLabel={oculta ? 'Mostrar contraseña' : 'Ocultar contraseña'}
            hitSlop={8}
          >
            <Ionicons
              name={oculta ? 'eye-outline' : 'eye-off-outline'}
              size={22}
              color={colors.textoSuave}
            />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <View style={styles.filaError}>
          <Ionicons name="alert-circle-outline" size={16} color={colors.error} />
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : null}
      {!error && ayuda ? <Text style={text.cuerpoSm}>{ayuda}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    gap: spacing.sm,
  },
  filaEtiqueta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  etiquetaNormal: {
    fontFamily: fonts.extrabold,
    fontSize: 14,
    color: colors.texto,
  },
  campo: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.borde,
    borderRadius: radius.md,
    backgroundColor: colors.superficie,
  },
  campoWeb: {
    minHeight: 48,
  },
  inputWeb: {
    minHeight: 44,
  },
  suave: {
    backgroundColor: colors.fondo,
    borderColor: colors.bordeInput,
  },
  input: {
    flex: 1,
    minHeight: 48,
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.texto,
    ...(Platform.OS === 'web' ? { outlineWidth: 0, outlineStyle: 'solid' } : null),
  },
  enfocado: {
    borderWidth: 2,
    borderColor: colors.verde,
  },
  conError: {
    borderWidth: 2,
    borderColor: '#F0A3AE',
    backgroundColor: '#FFF7F8',
  },
  filaError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  error: {
    ...text.cuerpoSm,
    color: colors.error,
    flexShrink: 1,
  },
});
