import { useAuth } from '@/context/AuthContext';
import { Button } from './Button';
import { EstadoVista } from './EstadoVista';

// Se muestra cuando la API responde 401: la sesión venció y hay que volver a ingresar
export function PideSesion() {
  const { cerrarSesion } = useAuth();
  return (
    <EstadoVista
      icono="lock"
      texto="Tu sesión"
      acento="venció"
      color="lila"
      degradado={['#F1E9FC', '#B9A0EA']}
      mensaje="Vuelve a ingresar para ver tus favoritos, tu plan y tu perfil."
    >
      <Button titulo="Iniciar sesión" iconoIzquierda="key" onPress={cerrarSesion} />
    </EstadoVista>
  );
}
