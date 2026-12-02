import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { useRetrasado } from '@/hooks/useRetrasado';
import { fechaLarga, iniciales, miles, nombreRol } from '@/lib/formato';
import { cambiarEstadoUsuario, listarUsuarios, obtenerResumen } from '@/services/admin';
import { fondoCss, fonts, vidrio } from '@/theme';
import type { ResumenAdmin, Rol, UsuarioAdmin } from '@/types';
import { BuscadorAdmin, CabeceraTabla, EncabezadoAdmin, Paginacion, POR_PAGINA, estilosTabla } from './AdminComun';
import { Alerta } from './Alerta';
import { Button } from './Button';
import { Cargando } from './Cargando';
import { Insignia } from './Insignia';
import { Segmentado } from './Segmentado';
import { Aparecer } from './Animaciones';

type Filtro = 'todos' | 'EXPLORADOR' | 'ORGANIZADOR' | 'desactivados';

const coloresAvatar = ['#E8635B', '#4AA6DC', '#9A7BE0', '#F2A03D', '#3FBFAE', '#E37B6E', '#7CBF45', '#E06B8C', '#5A7AA0'];

function Avatar({ nombre, id }: { nombre: string; id: number }) {
  const color = coloresAvatar[id % coloresAvatar.length];
  return (
    <View style={[styles.avatar, fondoCss(`radial-gradient(circle at 35% 30%, #FFFFFF55, ${color} 60%)`), { backgroundColor: color }]}>
      <Text style={styles.iniciales}>{iniciales(nombre)}</Text>
    </View>
  );
}

const columnas = [
  { texto: 'USUARIO', flex: 3 },
  { texto: 'ROL', flex: 1.5 },
  { texto: 'PLAN', flex: 1.1 },
  { texto: 'SE UNIÓ', flex: 1.3 },
  { texto: 'ESTADO', flex: 1.3 },
  { texto: 'ACCIÓN', flex: 1.3, derecha: true },
];

export function AdminUsuarios() {
  const { usuario: yo } = useAuth();
  const [texto, setTexto] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [usuarios, setUsuarios] = useState<UsuarioAdmin[]>();
  const [resumen, setResumen] = useState<ResumenAdmin>();
  const [error, setError] = useState('');
  const [cambiando, setCambiando] = useState<number>();
  const [intento, setIntento] = useState(0);
  const [pagina, setPagina] = useState(1);
  const textoBuscado = useRetrasado(texto.trim());
  const rol: Rol | undefined = filtro === 'EXPLORADOR' || filtro === 'ORGANIZADOR' ? filtro : undefined;

  useEffect(() => {
    obtenerResumen()
      .then(setResumen)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    let vigente = true;
    listarUsuarios(rol, textoBuscado)
      .then((lista) => {
        if (!vigente) return;
        setUsuarios(lista);
        setError('');
        setPagina(1);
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
      setUsuarios((lista) => lista?.map((item) => (item.id === usuario.id ? { ...item, activo: !item.activo } : item)));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos cambiar la cuenta');
    } finally {
      setCambiando(undefined);
    }
  }

  const lista = (usuarios ?? []).filter((u) => filtro !== 'desactivados' || !u.activo);
  const visibles = lista.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);
  const u = resumen?.usuarios;

  return (
    <>
      <EncabezadoAdmin
        texto="Gestiona los"
        acento="usuarios"
        detalle={u ? `${miles(u.total)} cuentas · ${miles(u.EXPLORADOR)} exploradores · ${miles(u.ORGANIZADOR)} organizadores` : undefined}
      />
      <View style={styles.filaFiltros}>
        <Segmentado
          opciones={[
            { valor: 'todos' as Filtro, etiqueta: u ? `Todos · ${miles(u.total)}` : 'Todos' },
            { valor: 'EXPLORADOR' as Filtro, etiqueta: 'Exploradores' },
            { valor: 'ORGANIZADOR' as Filtro, etiqueta: 'Organizadores' },
            { valor: 'desactivados' as Filtro, etiqueta: u ? `Desactivados · ${u.desactivados}` : 'Desactivados' },
          ]}
          valor={filtro}
          onCambiar={setFiltro}
          style={styles.segmento}
        />
        <BuscadorAdmin valor={texto} onCambiar={setTexto} placeholder="Buscar por nombre o correo" />
      </View>
      {error ? <Alerta mensaje={error} /> : null}
      <View style={[estilosTabla.tabla, vidrio]}>
        <CabeceraTabla columnas={columnas} />
        {!usuarios ? (
          error ? (
            <Button titulo="Reintentar" variante="secundario" iconoIzquierda="retry" onPress={() => setIntento((n) => n + 1)} />
          ) : (
            <Cargando mensaje="Cargando usuarios..." />
          )
        ) : visibles.length === 0 ? (
          <Text style={[estilosTabla.celdaSuave, styles.vacio]}>No hay usuarios con esos filtros.</Text>
        ) : (
          visibles.map((usuario, i) => (
            <Aparecer key={usuario.id} visible retraso={Math.min(i, 12) * 40}>
            <View style={estilosTabla.fila}>
              <View style={[styles.colUsuario, !usuario.activo && estilosTabla.apagada]}>
                <Avatar nombre={usuario.nombre} id={usuario.id} />
                <View style={styles.flex}>
                  <Text style={estilosTabla.principal} numberOfLines={1}>
                    {usuario.nombre}
                  </Text>
                  <Text style={estilosTabla.secundario} numberOfLines={1}>
                    {usuario.correo}
                  </Text>
                </View>
              </View>
              <View style={[{ flex: 1.5 }, !usuario.activo && estilosTabla.apagada]}>
                <Insignia texto={nombreRol(usuario.rol)} />
              </View>
              <Text style={[estilosTabla.celda, { flex: 1.1 }]}>{usuario.plan ?? (usuario.rol === 'ADMIN' ? '—' : 'Gratuito')}</Text>
              <Text style={[estilosTabla.celdaSuave, { flex: 1.3 }]}>{fechaLarga(usuario.creadoEn)}</Text>
              <View style={[styles.estado, { flex: 1.3 }]}>
                <View style={[styles.punto, { backgroundColor: usuario.activo ? '#5EA832' : '#CFC7CC' }]} />
                <Text style={estilosTabla.celda}>{usuario.activo ? 'Activa' : 'Desactivada'}</Text>
              </View>
              <View style={styles.colAccion}>
                {usuario.id === yo?.id ? (
                  <Text style={estilosTabla.celdaSuave}>Eres tú</Text>
                ) : (
                  <Button
                    titulo={usuario.activo ? 'Desactivar' : 'Activar'}
                    variante={usuario.activo ? 'peligro' : 'primario'}
                    tamano="sm"
                    iconoIzquierda={usuario.activo ? 'ban' : 'check'}
                    cargando={cambiando === usuario.id}
                    onPress={() => alternar(usuario)}
                  />
                )}
              </View>
            </View>
            </Aparecer>
          ))
        )}
        {usuarios && lista.length > 0 ? <Paginacion total={lista.length} pagina={pagina} onCambiar={setPagina} /> : null}
      </View>
      {usuarios && usuarios.length === 100 ? <Text style={styles.nota}>Se muestran las 100 cuentas más recientes. Usa el buscador para encontrar otras.</Text> : null}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  filaFiltros: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  segmento: { width: 620 },
  colUsuario: { flex: 3, flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFFFF', boxShadow: '0px 4px 10px rgba(0,0,0,0.12)' },
  iniciales: { fontFamily: fonts.extrabold, fontSize: 14, color: '#FFFFFF' },
  estado: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  punto: { width: 9, height: 9, borderRadius: 5 },
  colAccion: { flex: 1.3, alignItems: 'flex-end' },
  vacio: { padding: 20, textAlign: 'center' },
  nota: { fontFamily: fonts.semibold, fontSize: 12, color: '#7A6874' },
});
