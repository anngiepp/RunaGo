import { router } from 'expo-router';

// Si se abrió la pantalla directo (por ejemplo, desde un enlace en la web), vuelve a la bienvenida
export function volver() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/');
  }
}

// Igual, pero para las pantallas del organizador
export function volverAlPanel() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/panel');
  }
}
