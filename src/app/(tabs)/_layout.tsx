import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import ProcessingScreen from "../../components/ProcessingScreen";
import RoleTabBar from "../../components/RoleTabBar";
import { getRoleAccess } from "../../config/roleAccess";
import { useUserRole } from "../../context/RoleContext";
import { tokens } from "../../theme";

export default function RoleTabsLayout() {
  const { role, isGuest, loading } = useUserRole();
  const insets = useSafeAreaInsets();
  const access = getRoleAccess(role, isGuest);

  if (loading) return <ProcessingScreen />;

  return (
    <Tabs
      screenOptions={({ route }) => {
        const isVisible = access.tabs.some((tab) => tab.name === route.name);
        return {
          headerShown: false,
          href: isVisible ? undefined : null,
          tabBarStyle: {
            height: tokens.layout.tabBarHeight + insets.bottom,
            backgroundColor: tokens.colors.surface,
          },
        };
      }}
      tabBar={({ state }) => {
        const activeRoute = state.routes[state.index]?.name ?? "";
        const landingRoute = access.tabs[0]?.name;
        if (activeRoute !== landingRoute) return null;

        return (
          <RoleTabBar
            activeRoute={activeRoute}
            tabs={access.tabs}
            action={access.action}
          />
        );
      }}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="mapa" />
      <Tabs.Screen name="historicopagamentos" />
      <Tabs.Screen name="profile" />
      <Tabs.Screen name="search" />
      <Tabs.Screen name="entregas" />
      <Tabs.Screen name="rastreamentos" />
      <Tabs.Screen name="green-points" />
    </Tabs>
  );
}
