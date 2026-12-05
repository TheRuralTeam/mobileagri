import React, { useState } from "react";
import {
  Animated,
  Pressable,
  View,
  type AccessibilityRole,
  type AccessibilityState,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { motionEasing, tokens } from "../../theme";

export default function PressableScale({
  children,
  onPress,
  className,
  style,
  scale = tokens.motion.pressedScale,
  disabled,
  fill,
  accessibilityLabel,
  accessibilityRole,
  accessibilityState,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  className?: string;
  style?: StyleProp<ViewStyle>;
  scale?: number;
  disabled?: boolean;
  fill?: boolean;
  accessibilityLabel?: string;
  accessibilityRole?: AccessibilityRole;
  accessibilityState?: AccessibilityState;
}) {
  const [scaleValue] = useState(() => new Animated.Value(1));
  const [opacity] = useState(() => new Animated.Value(1));
  const reducedMotion = useReducedMotion();

  const animatePress = (pressed: boolean) => {
    const fade = Animated.timing(opacity, {
      toValue: pressed ? 0.76 : 1,
      duration: tokens.motion.fast,
      easing: motionEasing,
      useNativeDriver: true,
    });
    const scaleAnimation = reducedMotion
      ? Animated.timing(scaleValue, {
          toValue: 1,
          duration: tokens.motion.fast,
          useNativeDriver: true,
        })
      : Animated.spring(scaleValue, {
          toValue: pressed ? scale : 1,
          useNativeDriver: true,
          ...tokens.motion.spring,
        });

    Animated.parallel([fade, scaleAnimation]).start();
  };

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityRole}
      accessibilityState={accessibilityState}
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => animatePress(true)}
      onPressOut={() => animatePress(false)}
      style={fill ? { flex: 1 } : undefined}
    >
      <Animated.View
        style={[
          { opacity, transform: [{ scale: scaleValue }] },
          fill ? { flex: 1 } : null,
        ]}
      >
        <View className={className} style={[fill ? { flex: 1 } : null, style]}>
          {children}
        </View>
      </Animated.View>
    </Pressable>
  );
}
