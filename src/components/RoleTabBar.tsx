import * as Haptics from "expo-haptics";
import { type Href, useRouter } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import PressableScale from "./ui/PressableScale";
import Text from "./ui/Text";
import { IconTile } from "./ui/Primitives";
import type { RoleAction } from "../constants/roleActions";
import type { MainTabName, RoleTab } from "../config/roleAccess";
import { tokens } from "../theme";

const TAB_HREFS: Record<MainTabName, Href> = {
  home: "/home",
  mapa: "/mapa",
  historicopagamentos: "/historicopagamentos",
  profile: "/profile",
  search: "/search",
  entregas: "/entregas",
  rastreamentos: "/rastreamentos",
  "green-points": "/green-points",
};

type Props = {
  activeRoute: string;
  tabs: readonly RoleTab[];
  action: RoleAction;
};

export default function RoleTabBar({
  activeRoute,
  tabs,
  action,
}: Props) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleActionPress = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch((error) => {
      console.warn("[RoleTabBar] Não foi possível emitir a resposta háptica:", error);
    });
    router.push(action.route as Href);
  };

  return (
    <View
      accessibilityRole="tablist"
      style={{
        height: tokens.layout.tabBarHeight + insets.bottom,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-around",
        paddingHorizontal: tokens.layout.spacing[1],
        paddingBottom: insets.bottom,
        backgroundColor: tokens.colors.surface,
      }}
    >
      {tabs.slice(0, 2).map((tab) => (
        <TabButton
          key={tab.name}
          tab={tab}
          active={activeRoute === tab.name}
          onPress={() => router.navigate(TAB_HREFS[tab.name])}
        />
      ))}
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={action.label}
        onPress={handleActionPress}
        style={{
          minWidth: tokens.layout.touchTarget,
          minHeight: tokens.layout.touchTarget,
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          gap: tokens.layout.spacing[0],
        }}
      >
        <IconTile icon={action.icon} primary />
        <Text
          variant="caption"
          tone="primaryDark"
          numberOfLines={1}
          style={{ maxWidth: "100%", textAlign: "center" }}
        >
          {action.label}
        </Text>
      </PressableScale>
      {tabs.slice(2).map((tab) => (
        <TabButton
          key={tab.name}
          tab={tab}
          active={activeRoute === tab.name}
          onPress={() => router.navigate(TAB_HREFS[tab.name])}
        />
      ))}
    </View>
  );
}

function TabButton({
  tab,
  active,
  onPress,
}: {
  tab: RoleTab;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="tab"
      accessibilityLabel={tab.label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={{
        minWidth: tokens.layout.touchTarget,
        minHeight: tokens.layout.touchTarget,
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: tokens.layout.spacing[0],
      }}
    >
      <IconTile icon={tab.icon} active={active} />
      <Text
        variant="caption"
        tone={active ? "primaryDark" : "textMuted"}
        numberOfLines={1}
        style={{ maxWidth: "100%", textAlign: "center" }}
      >
        {tab.label}
      </Text>
    </PressableScale>
  );
}
