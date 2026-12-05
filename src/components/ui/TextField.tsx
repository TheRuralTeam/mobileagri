import React, { useState } from "react";
import {
  TextInput as NativeTextInput,
  type TextInputProps,
} from "react-native";

import { tokens } from "../../theme";

type Props = TextInputProps & {
  invalid?: boolean;
};

const baseStyle = {
  minHeight: tokens.layout.touchTarget,
  paddingHorizontal: tokens.layout.spacing[3],
  paddingVertical: tokens.layout.spacing[2],
  borderRadius: tokens.radii.button,
  backgroundColor: tokens.colors.surface,
  color: tokens.colors.text,
  fontFamily: tokens.typography.body.fontFamily,
  fontSize: tokens.typography.body.fontSize,
  lineHeight: tokens.typography.body.lineHeight,
  fontWeight: "500" as const,
};

const TextField = React.forwardRef<
  React.ElementRef<typeof NativeTextInput>,
  Props
>(function TextField(
  {
    invalid = false,
    multiline = false,
    accessibilityHint,
    onBlur,
    onFocus,
    placeholderTextColor,
    selectionColor,
    style,
    ...props
  },
  ref,
) {
  const [focused, setFocused] = useState(false);

  return (
    <NativeTextInput
      {...props}
      ref={ref}
      multiline={multiline}
      accessibilityHint={
        accessibilityHint ?? (invalid ? "Verifica este campo." : undefined)
      }
      placeholderTextColor={placeholderTextColor ?? tokens.colors.textMuted}
      selectionColor={selectionColor ?? tokens.colors.primary}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      style={[
        style,
        baseStyle,
        multiline
          ? {
              minHeight: tokens.layout.multilineMinHeight,
              paddingTop: tokens.layout.spacing[2],
              textAlignVertical: "top",
            }
          : null,
        {
          borderWidth: focused ? tokens.layout.focusRingWidth : 0,
          borderColor: tokens.colors.primary,
        },
      ]}
    />
  );
});

export default TextField;
