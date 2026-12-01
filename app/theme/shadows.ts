import type { ViewStyle } from 'react-native';

// Sombras suaves y cálidas, como en las vistas nuevas. boxShadow funciona en web y en Android 9+
export const shadows = {
  dura: { boxShadow: '0px 10px 28px rgba(58, 46, 57, 0.10)' },
  duraSm: { boxShadow: '0px 6px 18px rgba(58, 46, 57, 0.08)' },
  suave: { boxShadow: '0px 4px 14px rgba(58, 46, 57, 0.07)' },
  halo: { boxShadow: '0px 0px 0px 4px rgba(154, 208, 93, 0.35)' },
  // Brillo del botón verde
  verde: { boxShadow: '0px 6px 16px rgba(110, 170, 50, 0.35)' },
  naranja: { boxShadow: '0px 6px 16px rgba(232, 145, 55, 0.35)' },
} satisfies Record<string, ViewStyle>;
