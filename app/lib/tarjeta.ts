// Tarjeta de prueba: solo se ordena y se revisa el formato. Nunca se guarda
export function formatearNumeroTarjeta(texto: string) {
  return texto
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1 ');
}

// "1230" → "12/30"
export function formatearVence(texto: string) {
  const digitos = texto.replace(/\D/g, '').slice(0, 4);
  return digitos.length > 2 ? `${digitos.slice(0, 2)}/${digitos.slice(2)}` : digitos;
}

export type DatosTarjeta = { nombre: string; numero: string; vence: string; cvc: string };

export function validarTarjeta(tarjeta: DatosTarjeta, ahora = new Date()) {
  const errores: Partial<Record<keyof DatosTarjeta, string>> = {};
  if (tarjeta.nombre.trim().length < 3) errores.nombre = 'Escribe el nombre de la tarjeta';
  if (tarjeta.numero.replace(/\s/g, '').length !== 16) errores.numero = 'Deben ser 16 dígitos';

  const vence = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(tarjeta.vence);
  if (!vence) {
    errores.vence = 'Usa MM/AA';
  } else if (new Date(Date.UTC(2000 + Number(vence[2]), Number(vence[1]), 1)) <= ahora) {
    errores.vence = 'La tarjeta está vencida';
  }

  if (!/^\d{3,4}$/.test(tarjeta.cvc)) errores.cvc = '3 o 4 dígitos';
  return errores;
}

// "S/ 9,90"
export function precioPlan(precio: number) {
  return precio === 0 ? 'S/ 0' : `S/ ${precio.toFixed(2).replace('.', ',')}`;
}
