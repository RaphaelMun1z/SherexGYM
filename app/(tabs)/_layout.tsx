import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useColors } from '@/theme/use-colors';

const tabs = [
  { name: 'index', title: 'Treinos', icon: 'dumbbell' },
  { name: 'exercises', title: 'Exercícios', icon: 'arm-flex' },
  { name: 'calendar', title: 'Calendário', icon: 'calendar-month' },
  { name: 'analytics', title: 'Análises', icon: 'chart-line' },
  { name: 'profile', title: 'Perfil', icon: 'account-circle-outline' },
] as const;

export default function TabLayout() {
  const colors = useColors();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.accent,
      tabBarInactiveTintColor: colors.muted,
      tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 62, paddingBottom: 6 },
      tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
    }}>
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ focused, size }) => <MaterialCommunityIcons name={tab.icon} color={focused ? colors.accent : colors.muted} size={size} />,
          }}
        />
      ))}
    </Tabs>
  );
}
