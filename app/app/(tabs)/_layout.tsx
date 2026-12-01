import { Tabs } from 'expo-router';
import { BarraPestanas } from '@/components/BarraPestanas';
import { useEsMovil } from '@/hooks/useEsMovil';

export default function TabsLayout() {
  const esMovil = useEsMovil();

  return (
    <Tabs
      tabBar={(props) => <BarraPestanas {...props} />}
      screenOptions={{ headerShown: false, tabBarPosition: esMovil ? 'bottom' : 'top' }}
    >
      <Tabs.Screen name="index" options={{ title: 'Explorar' }} />
      <Tabs.Screen name="buscar" options={{ title: 'Buscar' }} />
      <Tabs.Screen name="rutas" options={{ title: 'Rutas' }} />
      <Tabs.Screen name="plan" options={{ title: 'Mi plan' }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}
