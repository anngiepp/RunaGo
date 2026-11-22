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
  totalFavoritos: number;
  alternarFavorito: (eventoId: number) => Promise<void>;
  recargar: () => void;
};

const FavoritosContext = createContext<FavoritosContextValue | null>(null);

type Guardados = { usuarioId: number; favoritos: Set<number> };

// Guarda qué eventos son favoritos para que el corazón se vea igual en todas las pantallas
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
        setGuardados({ usuarioId, favoritos: new Set(lista.map((evento) => evento.id)) }),
      )
      .catch(() => setGuardados({ usuarioId, favoritos: new Set() }));
  }, [usuarioId, intento]);

  // Si cambia la sesión, no se muestran los favoritos de la cuenta anterior
  const favoritos = useMemo(
    () =>
      guardados && guardados.usuarioId === usuarioId ? guardados.favoritos : new Set<number>(),
    [guardados, usuarioId],
  );

  const actualizar = useCallback(
    (eventoId: number, guardar: boolean) => {
      setGuardados((actual) => {
        if (!usuarioId) return actual;
        const nuevos = new Set(actual?.usuarioId === usuarioId ? actual.favoritos : []);
        if (guardar) nuevos.add(eventoId);
        else nuevos.delete(eventoId);
        return { usuarioId, favoritos: nuevos };
      });
    },
    [usuarioId],
  );

  const alternarFavorito = useCallback(
    async (eventoId: number) => {
      const guardar = !favoritos.has(eventoId);
      actualizar(eventoId, guardar);
      try {
        if (guardar) await favoritosService.agregarFavorito(eventoId);
        else await favoritosService.quitarFavorito(eventoId);
      } catch (error) {
        actualizar(eventoId, !guardar);
        throw error;
      }
    },
    [favoritos, actualizar],
  );

  const valor: FavoritosContextValue = {
    esFavorito: (eventoId) => favoritos.has(eventoId),
    totalFavoritos: favoritos.size,
    alternarFavorito,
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
