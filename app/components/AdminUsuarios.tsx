import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { useRetrasado } from '@/hooks/useRetrasado';
import { nombreRol } from '@/lib/formato';
import { cambiarEstadoUsuario, listarUsuarios } from '@/services/admin';
import { colors, spacing, text } from '@/theme';
import type { Rol, UsuarioAdmin } from '@/types';
import { Alerta } from './Alerta';
import { Button } from './Button';
import { Card } from './Card';
import { Cargando } from './Cargando';
import { Chip } from './Chip';
import { Input } from './Input';
import { Insignia } from './Insignia';

const filtrosRol: { valor?: Rol; etiqueta: string }[] = [
  { etiqueta: 'Todos' },
  { valor: 'EXPLORADOR', etiqueta: 'Exploradores' },
  { valor: 'ORGANIZADOR', etiqueta: 'Organizadores' },
  { valor: 'ADMIN', etiqueta: 'Administradores' },
];

export function AdminUsuarios() {
  const { usuario: yo } = useAuth();
  const [texto, setTexto] = useState('');
  const [rol, setRol] = useState<Rol>();
  const [usuarios, setUsuarios] = useState<UsuarioAdmin[]>();
  const [error, setError] = useState('');
  const [cambiando, setCambiando] = useState<number>();
  const [intento, setIntento] = useState(0);
  const textoBuscado = useRetrasado(texto.trim());

  useEffect(() => {
    let vigente = true;
    listarUsuarios(rol, textoBuscado)
      .then((lista) => {
        if (!vigente) return;
        setUsuarios(lista);
        setError('');
      })
      .catch((e: Error) => vigente && setError(e.message));
    return () => {
      vigente = false;
    };
  }, [rol, textoBuscado, intento]);

  async function alternar(usuario: UsuarioAdmin) {
    setCambiando(usuario.id);
    setError('');
    try {
      await cambiarEstadoUsuario(usuario.id, !usuario.activo);
      setUsuarios((lista) =>
        lista?.map((item) => (item.id === usuario.id ? { ...item, activo: !item.activo } : item)),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos cambiar la cuenta');
    } finally {
      setCambiando(undefined);
    }
  }

  return (
    <View style={styles.contenedor}>
      <Input
        etiqueta="Buscar usuarios"
        icono="search-outline"
        placeholder="Nombre o correo"
        value={texto}
        onChangeText={setTexto}
        autoCapitalize="none"
      />
      <View style={styles.chips}>
        {filtrosRol.map((filtro) => (
          <Chip
            key={filtro.etiqueta}
            etiqueta={filtro.etiqueta}
            seleccionado={filtro.valor === rol}
            onPress={() => setRol(filtro.valor)}
          />
        ))}
      </View>
      {error ? (
        <View style={styles.estado}>
          <Alerta mensaje={error} />
          {!usuarios ? (
            <Button
              titulo="Reintentar"
              variante="contorno"
              onPress={() => setIntento((numero) => numero + 1)}
            />
          ) : null}
        </View>
      ) : null}
      {!usuarios ? (
        error ? null : (
          <Cargando mensaje="Cargando usuarios..." />
        )
      ) : usuarios.length === 0 ? (
        <Text style={[text.cuerpo, styles.vacio]}>No hay usuarios con esos filtros.</Text>
      ) : (
        <>
          <Text style={text.cuerpoSm}>
            {usuarios.length} {usuarios.length === 1 ? 'usuario' : 'usuarios'}
            {usuarios.length === 100 ? ' (se muestran los 100 más recientes)' : ''}
          </Text>
          {usuarios.map((usuario) => (
            <Card key={usuario.id} style={styles.fila}>
              <View style={styles.datos}>
                <Text style={text.subtitulo}>{usuario.nombre}</Text>
                <Text style={text.cuerpoSm}>{usuario.correo}</Text>
                <View style={styles.chips}>
                  <Insignia texto={nombreRol(usuario.rol)} />
                  {usuario.plan ? <Insignia texto={`Plan ${usuario.plan}`} /> : null}
                  <Insignia texto={usuario.activo ? 'Activo' : 'Desactivado'} />
                </View>
              </View>
              {usuario.id === yo?.id ? (
                <Text style={text.cuerpoSm}>Eres tú</Text>
              ) : (
                <Button
                  titulo={usuario.activo ? 'Desactivar' : 'Activar'}
                  variante={usuario.activo ? 'contorno' : 'primario'}
                  cargando={cambiando === usuario.id}
                  onPress={() => alternar(usuario)}
                />
              )}
            </Card>
          ))}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    gap: spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  estado: {
    gap: spacing.sm,
  },
  vacio: {
    color: colors.textoSuave,
  },
  fila: {
    padding: spacing.md,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  datos: {
    flex: 1,
    minWidth: 220,
    gap: spacing.xs,
  },
});
