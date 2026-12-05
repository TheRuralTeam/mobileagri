import React from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useRouter } from "expo-router";
import { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Icon, { type IconName } from "../Icon";
import PressableScale from "./PressableScale";
import Text from "./Text";
import { tokens } from "../../theme";

type ButtonVariant = "primary" | "secondary" | "text" | "danger";

type ButtonBaseProps = {
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
};

type ButtonProps = ButtonBaseProps &
  (
    | { iconOnly: true; icon: IconName; accessibilityLabel: string; label?: never }
    | { iconOnly?: false; label: string; accessibilityLabel?: string }
  );

const buttonColors: Record<
  ButtonVariant,
  { backgroundColor: string; textTone: "surface" | "primaryDark" | "dangerText"; iconTone: "inverse" | "primaryDark" | "danger" }
> = {
  primary: {
    backgroundColor: tokens.colors.primary,
    textTone: "surface",
    iconTone: "inverse",
  },
  secondary: {
    backgroundColor: tokens.colors.surfaceTint,
    textTone: "primaryDark",
    iconTone: "primaryDark",
  },
  danger: {
    backgroundColor: tokens.colors.surface,
    textTone: "dangerText",
    iconTone: "danger",
  },
  text: {
    backgroundColor: "transparent",
    textTone: "primaryDark",
    iconTone: "primaryDark",
  },
};

export function IconTile({
  icon,
  active = false,
  primary = false,
  disabled = false,
  size = tokens.layout.iconButtonSize,
}: {
  icon: IconName;
  active?: boolean;
  primary?: boolean;
  disabled?: boolean;
  size?: number;
}) {
  const backgroundColor = primary
    ? disabled
      ? tokens.colors.textMuted
      : tokens.colors.primary
    : active
      ? tokens.colors.surfaceTint
      : "transparent";
  const tone = primary ? "inverse" : disabled ? "textMuted" : active ? "primaryDark" : "textMuted";

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: tokens.radii.button,
        backgroundColor,
      }}
    >
      <Icon name={icon} tone={tone} />
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  icon,
  iconOnly = false,
  accessibilityLabel,
  style,
}: ButtonProps) {
  const colors = buttonColors[variant];
  const isDisabled = disabled || loading;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={iconOnly ? accessibilityLabel : accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={[
        {
          minHeight: tokens.layout.touchTarget,
          minWidth: iconOnly ? tokens.layout.touchTarget : undefined,
          paddingHorizontal: iconOnly ? 0 : tokens.layout.spacing[3],
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "row",
          gap: tokens.layout.spacing[1],
          borderRadius: tokens.radii.button,
          backgroundColor: isDisabled ? tokens.colors.surfaceTint : colors.backgroundColor,
          opacity: isDisabled ? 0.72 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={isDisabled ? tokens.colors.textMuted : tokens.colors[colors.textTone]}
          size="small"
        />
      ) : icon ? (
        <Icon
          name={icon}
          size={tokens.icons.defaultSize}
          tone={isDisabled ? "textMuted" : colors.iconTone}
        />
      ) : null}
      {iconOnly ? null : (
        <Text
          variant="label"
          tone={isDisabled ? "textMuted" : colors.textTone}
          numberOfLines={2}
        >
          {label}
        </Text>
      )}
    </PressableScale>
  );
}

type CardProps =
  | {
      children: React.ReactNode;
      style?: StyleProp<ViewStyle>;
      onPress?: never;
      accessibilityLabel?: never;
    }
  | {
      children: React.ReactNode;
      style?: StyleProp<ViewStyle>;
      onPress: () => void;
      accessibilityLabel: string;
    };

export function Card(props: CardProps) {
  const { children, style } = props;
  const content = (
    <View
      style={[
        {
          padding: tokens.layout.spacing[3],
          borderRadius: tokens.radii.card,
          backgroundColor: tokens.colors.surface,
        },
        style,
      ]}
    >
      {children}
    </View>
  );

  if (!props.onPress) return content;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel}
      onPress={props.onPress}
      style={{ minHeight: tokens.layout.touchTarget }}
    >
      {content}
    </PressableScale>
  );
}

export function Chip({
  label,
  selected = false,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
}) {
  const content = (
    <View
      style={{
        minHeight: tokens.layout.statusPillHeight,
        paddingHorizontal: tokens.layout.spacing[2],
        alignItems: "center",
        justifyContent: "center",
        borderRadius: tokens.radii.pill,
        backgroundColor: selected ? tokens.colors.surfaceTint : tokens.colors.surface,
      }}
    >
      <Text variant="label" tone={selected ? "primaryDark" : "textMuted"} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );

  if (!onPress) return content;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={{ minHeight: tokens.layout.touchTarget, justifyContent: "center" }}
    >
      {content}
    </PressableScale>
  );
}

type StatusKind = "success" | "warning" | "danger" | "neutral";

const statusStyles: Record<
  StatusKind,
  { backgroundColor: string; tone: "primaryDark" | "text" | "dangerText" | "textMuted"; icon: IconName; iconTone: "primaryDark" | "text" | "danger" | "textMuted" }
> = {
  success: {
    backgroundColor: tokens.colors.surfaceTint,
    tone: "primaryDark",
    icon: "check-circle",
    iconTone: "primaryDark",
  },
  warning: {
    backgroundColor: tokens.colors.amber,
    tone: "text",
    icon: "alert-circle",
    iconTone: "text",
  },
  danger: {
    backgroundColor: tokens.colors.surface,
    tone: "dangerText",
    icon: "alert-circle",
    iconTone: "danger",
  },
  neutral: {
    backgroundColor: tokens.colors.surfaceTint,
    tone: "textMuted",
    icon: "info",
    iconTone: "textMuted",
  },
};

export function StatusPill({
  label,
  kind,
}: {
  label: string;
  kind: StatusKind;
}) {
  const status = statusStyles[kind];

  return (
    <View
      accessibilityRole="text"
      style={{
        minHeight: tokens.layout.statusPillHeight,
        flexDirection: "row",
        alignItems: "center",
        gap: tokens.layout.spacing[1],
        paddingHorizontal: tokens.layout.spacing[2],
        borderRadius: tokens.radii.pill,
        backgroundColor: status.backgroundColor,
      }}
    >
      <Icon name={status.icon} size={tokens.icons.defaultSize} tone={status.iconTone} />
      <Text variant="caption" tone={status.tone} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function Badge({
  label,
  kind = "neutral",
}: {
  label: string;
  kind?: StatusKind;
}) {
  const status = statusStyles[kind];

  return (
    <View
      style={{
        minHeight: tokens.layout.badgeHeight,
        minWidth: tokens.layout.badgeHeight,
        paddingHorizontal: tokens.layout.spacing[1],
        alignItems: "center",
        justifyContent: "center",
        borderRadius: tokens.radii.pill,
        backgroundColor: status.backgroundColor,
      }}
    >
      <Text variant="caption" tone={status.tone} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

function initialsFor(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

export function Avatar({
  name,
  size = tokens.layout.avatarSize,
}: {
  name: string;
  size?: number;
}) {
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={name}
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: tokens.radii.pill,
        backgroundColor: tokens.colors.surfaceTint,
      }}
    >
      <Text variant="label" tone="primaryDark">
        {initialsFor(name)}
      </Text>
    </View>
  );
}

export function ListItem({
  title,
  subtitle,
  icon,
  onPress,
}: {
  title: string;
  subtitle?: string;
  icon?: IconName;
  onPress?: () => void;
}) {
  const content = (
    <View
      style={{
        minHeight: tokens.layout.touchTarget,
        flexDirection: "row",
        alignItems: "center",
        gap: tokens.layout.spacing[2],
        paddingVertical: tokens.layout.spacing[2],
      }}
    >
      {icon ? <Icon name={icon} tone="primaryDark" /> : null}
      <View style={{ flex: 1 }}>
        <Text variant="label" numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" tone="textMuted" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {onPress ? <Icon name="chevron-right" tone="textMuted" /> : null}
    </View>
  );

  if (!onPress) return content;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      onPress={onPress}
    >
      {content}
    </PressableScale>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: IconName;
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <View
      style={{
        alignItems: "center",
        padding: tokens.layout.spacing[4],
        gap: tokens.layout.spacing[2],
      }}
    >
      <Icon name={icon} size={tokens.icons.defaultSize * 2} tone="primaryDark" />
      <Text variant="subtitle" style={{ textAlign: "center" }}>
        {title}
      </Text>
      <Text variant="body" tone="textMuted" style={{ textAlign: "center" }}>
        {description}
      </Text>
      <Button label={actionLabel} onPress={onAction} />
    </View>
  );
}

export function Skeleton({
  width = "100%",
  height = tokens.layout.skeletonHeight,
  style,
}: {
  width?: number | `${number}%`;
  height?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel="A carregar conteúdo"
      style={[
        {
          width,
          height,
          borderRadius: tokens.radii.button,
          backgroundColor: tokens.colors.surfaceTint,
        },
        style,
      ]}
    />
  );
}

export function ScreenHeader({
  title,
  showBack = false,
  showUtilities = true,
  messageCount,
  notificationCount,
  onBack,
  onMessages,
  onNotifications,
}: {
  title: string;
  showBack?: boolean;
  showUtilities?: boolean;
  messageCount?: number;
  notificationCount?: number;
  onBack?: () => void;
  onMessages?: () => void;
  onNotifications?: () => void;
}) {
  const router = useRouter();
  const buttonSize = tokens.layout.iconButtonSize;

  const counterButton = (
    icon: IconName,
    label: string,
    count: number | undefined,
    onPress: () => void,
  ) => (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={count && count > 0 ? `${label}, ${count} por ler` : label}
      onPress={onPress}
      style={{
        width: buttonSize,
        height: buttonSize,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <IconTile icon={icon} />
      {count !== undefined && count > 0 ? (
        <View
          style={{
            position: "absolute",
            right: 0,
            top: 0,
              minWidth: tokens.layout.badgeHeight,
              height: tokens.layout.badgeHeight,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: tokens.radii.pill,
            backgroundColor: tokens.colors.primaryDark,
          }}
        >
          <Text variant="caption" tone="surface">
            {count > 99 ? "99+" : String(count)}
          </Text>
        </View>
      ) : null}
    </PressableScale>
  );

  return (
    <View
      style={{
        minHeight: tokens.layout.iconButtonSize + tokens.layout.spacing[2],
        flexDirection: "row",
        alignItems: "center",
        gap: tokens.layout.spacing[1],
        paddingHorizontal: tokens.layout.spacing[2],
        backgroundColor: tokens.colors.canvas,
      }}
    >
      {showBack ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          onPress={onBack ?? (() => router.back())}
          style={{
            width: buttonSize,
            height: buttonSize,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <IconTile icon="arrow-left" />
        </PressableScale>
      ) : null}
      <Text variant="subtitle" numberOfLines={1} style={{ flex: 1 }}>
        {title}
      </Text>
      {showUtilities ? (
        <>
          {counterButton(
            "message",
            "Mensagens",
            messageCount,
            onMessages ?? (() => router.push("/conversations")),
          )}
          {counterButton(
            "bell",
            "Notificações",
            notificationCount,
            onNotifications ?? (() => router.push("/notifications")),
          )}
        </>
      ) : null}
    </View>
  );
}

export function Timeline({
  steps,
  currentStep,
}: {
  steps: string[];
  currentStep: number;
}) {
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: steps.length, now: currentStep + 1 }}>
      {steps.map((step, index) => {
        const complete = index < currentStep;
        const active = index === currentStep;
        const tone = complete || active ? "primaryDark" : "textMuted";

        return (
          <View
            key={`${step}-${index}`}
            style={{
              minHeight: tokens.layout.touchTarget,
              flexDirection: "row",
              alignItems: "center",
              gap: tokens.layout.spacing[2],
            }}
          >
            <Icon
              name={complete ? "check-circle" : active ? "clock" : "circle"}
              tone={tone}
            />
            <Text variant={active ? "label" : "body"} tone={tone}>
              {step}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function BottomSheet({
  visible,
  title,
  children,
  onClose,
}: {
  visible: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reducedMotion ? "none" : "slide"}
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          justifyContent: "flex-end",
          backgroundColor: tokens.effects.scrim,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar"
          onPress={onClose}
          style={{ flex: 1 }}
        />
        <View
          style={{
            padding: tokens.layout.spacing[3],
            paddingBottom: Math.max(insets.bottom, tokens.layout.spacing[3]),
            gap: tokens.layout.spacing[2],
            borderTopLeftRadius: tokens.radii.sheet,
            borderTopRightRadius: tokens.radii.sheet,
            backgroundColor: tokens.colors.surface,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text variant="subtitle" style={{ flex: 1 }}>
              {title}
            </Text>
            <Button
              iconOnly
              icon="close"
              accessibilityLabel="Fechar"
              variant="secondary"
              onPress={onClose}
            />
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}
