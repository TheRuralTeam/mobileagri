import React from "react";
import type { StyleProp, ViewStyle } from "react-native";

import type { IconName } from "./Icon";
import { Button as SharedButton } from "./ui/Primitives";
import { tokens } from "../theme";

export const COLORS = {
  primary: tokens.colors.primary,
  primaryLight: tokens.colors.sprout,
  primaryDark: tokens.colors.primaryDark,
  tint: tokens.colors.surfaceTint,
  tintSoft: tokens.colors.canvas,
  text: tokens.colors.text,
  muted: tokens.colors.textMuted,
  faint: tokens.colors.textMuted,
  line: tokens.colors.border,
  bg: tokens.colors.canvas,
  red: tokens.colors.danger,
  redText: tokens.colors.dangerText,
  redSoft: tokens.colors.surfaceTint,
  white: tokens.colors.surface,
};

export const ELEVATION = {
  none: {},
  soft: {},
  raised: {},
};

export const SHADOW = {
  soft: ELEVATION.soft,
  tiny: ELEVATION.soft,
  glow: ELEVATION.raised,
};

export { default as Text } from "./ui/Text";
export { default as TextField } from "./ui/TextField";
export {
  Avatar,
  Badge,
  BottomSheet,
  Button,
  Card,
  Chip,
  EmptyState,
  IconTile,
  ListItem,
  ScreenHeader,
  Skeleton,
  StatusPill,
  Timeline,
} from "./ui/Primitives";
export { default as PressableScale } from "./ui/PressableScale";

export function ShineButton({
  onPress,
  label,
  icon,
  height = tokens.layout.touchTarget,
  disabled,
  style,
}: {
  onPress: () => void;
  label: string;
  icon?: IconName;
  height?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <SharedButton
      label={label}
      onPress={onPress}
      disabled={disabled}
      icon={icon}
      style={[{ height }, style]}
    />
  );
}