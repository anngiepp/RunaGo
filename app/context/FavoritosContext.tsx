import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import * as favoritosService from '@/services/favoritos';
import { useAuth } from './AuthContext';

type FavoritosContextValue = {
  esFavorito: (eventoId: number) => boolean;
  estaEnPlan: (eventoId: number) => boolean;
  totalFavoritos: number;
  totalEnPlan: number;
  alternarFavorito: (eventoId: number) => Promise<void>;
  alternarPlan: (eventoId: number) => Promise<void>;
  recargar: () => void;
};

const FavoritosContext = createContext<FavoritosContextValue | null>(null);

type Guardados = { usuarioId: number; favoritos: Set<number>; enPlan: Set<number> };

// Guarda qué eventos son favoritos y cuáles están en el plan, para que se vean igual en todas las pantallas
export function FavoritosProvider({ children }: { children: ReactNode }) {
  const { usuario } = useAuth();
  const usuarioId = usuario?.rol === 'EXPLORADOR' ? usuario.id : undefined;
  const [guardados, setGuardados] = useState<Guardados>();
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    if (!usuarioId) return;
    favoritosService
      .listarFavoritos()
      .then((lista) =>
        setGuardados({
          usuarioId,
          favoritos: new Set(lista.map((evento) => evento.id)),
          enPlan: new Set(lista.filter((evento) => evento.enPlan).map((evento) => evento.id)),
        }),
      )
      .catch(() => setGuardados({ usuarioId, favoritos: new Set(), enPlan: new Set() }));
  }, [usuarioId, intento]);

  // Si cambia la sesión, no se muestran los favoritos de la cuenta anterior
  const actuales = useMemo(
    () =>
      guardados && guardados.usuarioId === usuarioId
        ? guardados
        : { favoritos: new Set<number>(), enPlan: new Set<number>() },
    [guardados, usuarioId],
  );
  const { favoritos, enPlan } = actuales;

  // Cambia un evento en favoritos y/o en el plan sin esperar a la API
  const actualizar = useCallback(
    (eventoId: number, cambios: { favorito?: boolean; plan?: boolean }) => {
      setGuardados((actual) => {
        if (!usuarioId) return actual;
        const mismo = actual?.usuarioId === usuarioId;
        const nuevosFavoritos = new Set(mismo ? actual.favoritos : []);
        const nuevosEnPlan = new Set(mismo ? actual.enPlan : []);
        if (cambios.favorito === true) nuevosFavoritos.add(eventoId);
        if (cambios.favorito === false) {
          nuevosFavoritos.delete(eventoId);
          nuevosEnPlan.delete(eventoId);
        }
        if (cambios.plan === true) {
          nuevosEnPlan.add(eventoId);
          nuevosFavoritos.add(eventoId);
        }
        if (cambios.plan === false) nuevosEnPlan.delete(eventoId);
        return { usuarioId, favoritos: nuevosFavoritos, enPlan: nuevosEnPlan };
      });
    },
    [usuarioId],
  );

  const alternarFavorito = useCallback(
    async (eventoId: number) => {
      const guardar = !favoritos.has(eventoId);
      const estabaEnPlan = enPlan.has(eventoId);
      actualizar(eventoId, { favorito: guardar });
      try {
        if (guardar) await favoritosService.agregarFavorito(eventoId);
        else await favoritosService.quitarFavorito(eventoId);
      } catch (error) {
        actualizar(eventoId, { favorito: !guardar, plan: estabaEnPlan || undefined });
        throw error;
      }
    },
    [favoritos, enPlan, actualizar],
  );

  const alternarPlan = useCallback(
    async (eventoId: number) => {
      const agregar = !enPlan.has(eventoId);
      const eraFavorito = favoritos.has(eventoId);
      actualizar(eventoId, { plan: agregar });
      try {
        await favoritosService.cambiarPlan(eventoId, agregar);
      } catch (error) {
        actualizar(eventoId, { plan: !agregar, favorito: eraFavorito ? undefined : false });
        throw error;
      }
    },
    [favoritos, enPlan, actualizar],
  );

  const valor: FavoritosContextValue = {
    esFavorito: (eventoId) => favoritos.has(eventoId),
    estaEnPlan: (eventoId) => enPlan.has(eventoId),
    totalFavoritos: favoritos.size,
    totalEnPlan: enPlan.size,
    alternarFavorito,
    alternarPlan,
    recargar: () => setIntento((n) => n + 1),
  };

  return <FavoritosContext.Provider value={valor}>{children}</FavoritosContext.Provider>;
}

export function useFavoritos() {
  const contexto = useContext(FavoritosContext);
  if (!contexto) {
    throw new Error('useFavoritos debe usarse dentro de FavoritosProvider');
  }
  return contexto;
}
