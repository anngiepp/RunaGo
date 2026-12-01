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
import { Icono } from './Icono';
import type { NombreIcono } from '@/theme';
import { useEsMovil } from '@/hooks/useEsMovil';
import { colors, fonts, spacing, text, trazos } from '@/theme';

const trazosIcono = trazos;

type Props = TextInputProps & {
  etiqueta: string;
  error?: string;
  ayuda?: string;
  invalido?: boolean;
  icono?: ComponentProps<typeof Ionicons>['name'] | NombreIcono;
  colorIcono?: string;
  compacto?: boolean;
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
  colorIcono = '#4E8A2A',
  compacto = false,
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
          compacto && styles.compacto,
          relleno === 'suave' && styles.suave,
          enfocado && styles.enfocado,
          conError && styles.conError,
        ]}
      >
        {icono ? (
          icono in trazosIcono ? (
            <Icono nombre={icono as NombreIcono} tamano={18} color={conError ? colors.error : colorIcono} />
          ) : (
            <Ionicons name={icono as ComponentProps<typeof Ionicons>['name']} size={18} color={conError ? colors.error : colorIcono} />
          )
        ) : null}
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
            <Icono nombre={oculta ? 'eye' : 'eyeoff'} tamano={20} color="#9A8893" />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <View style={styles.filaError}>
          <Icono nombre="alert" tamano={14} color={colors.error} grosor={2.4} />
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : null}
      {!error && ayuda ? <Text style={text.cuerpoSm}>{ayuda}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    gap: 6,
  },
  filaEtiqueta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 4,
  },
  etiquetaNormal: {
    fontFamily: fonts.extrabold,
    fontSize: 13,
    color: '#3A2E39',
  },
  campo: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.92)',
    boxShadow: 'inset 0px 2px 4px rgba(90, 120, 150, 0.08), 0px 4px 10px rgba(90, 120, 150, 0.08)',
  },
  campoWeb: {
    minHeight: 52,
    paddingHorizontal: 18,
  },
  compacto: {
    minHeight: 44,
    paddingHorizontal: 14,
  },
  inputWeb: {
    minHeight: 44,
  },
  suave: {
    backgroundColor: 'rgba(255,255,255,0.8)',
  },
  input: {
    flex: 1,
    minHeight: 40,
    fontFamily: fonts.semibold,
    fontSize: 14.5,
    color: '#3A2E39',
    ...(Platform.OS === 'web' ? { outlineWidth: 0, outlineStyle: 'solid' } : null),
  },
  enfocado: {
    borderColor: '#BFE39A',
    boxShadow: '0px 0px 0px 3px rgba(142, 201, 79, 0.25), 0px 4px 10px rgba(90, 120, 150, 0.08)',
  },
  conError: {
    borderColor: '#F0A59F',
    boxShadow: '0px 0px 0px 2.5px rgba(217, 72, 63, 0.18)',
  },
  filaError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 6,
  },
  error: {
    fontFamily: fonts.bold,
    fontSize: 11.5,
    color: colors.error,
    flexShrink: 1,
  },
});
