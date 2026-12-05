
import { View } from "react-native";

import { type Href, useRouter } from "expo-router";

import { useUserRole } from "../../context/RoleContext";
import PressableScale from "./PressableScale";
import Text from "./Text";
import { IconTile } from "./Primitives";
import { tokens } from "../../theme";

import {
    FALLBACK_ACTION,
    ROLE_ACTIONS,
} from "../../constants/roleActions";

interface RoleActionButtonProps {
  compact?: boolean;
}

export default function RoleActionButton({
  compact = false,
}: RoleActionButtonProps) {
  const router = useRouter();

  const { role, loading } = useUserRole();

  const action =
    role && ROLE_ACTIONS[role]
      ? ROLE_ACTIONS[role]
      : FALLBACK_ACTION;

  function handlePress() {
    if (loading) return;

    router.push(action.route as Href);
  }

  return (
    <View style={{ alignItems: "center", justifyContent: "center", width: compact ? 44 : 86 }}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={action.label}
        accessibilityState={{ disabled: loading }}
        disabled={loading}
        onPress={handlePress}
        style={{
          width: tokens.layout.touchTarget,
          height: tokens.layout.touchTarget,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <IconTile icon={action.icon} primary disabled={loading} />
      </PressableScale>

      {!compact && (
        <Text
          variant="caption"
          tone="textMuted"
          numberOfLines={1}
          style={{ maxWidth: "100%", textAlign: "center" }}
        >
          {loading ? "..." : action.label}
        </Text>
      )}
    </View>
  );
}