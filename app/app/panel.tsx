import { MisEventos, PanelAdmin } from '@/components';
import { useAuth } from '@/context/AuthContext';

// Organizador → sus eventos. Administrador → panel de administración
export default function PanelScreen() {
  const { usuario } = useAuth();
  if (!usuario) return null;
  return usuario.rol === 'ORGANIZADOR' ? <MisEventos /> : <PanelAdmin />;
}
