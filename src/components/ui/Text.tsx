import React from "react";
import {
  Text as NativeText,
  useWindowDimensions,
  type StyleProp,
  type TextProps,
  type TextStyle,
} from "react-native";

import { tokens, type ColorToken, type TextVariant } from "../../theme";

type Props = Omit<TextProps, "style"> & {
  variant?: TextVariant;
  tone?: ColorToken;
  style?: StyleProp<TextStyle>;
};

export default function Text({
  variant = "body",
  tone = "text",
  style,
  ...props
}: Props) {
  const { fontScale } = useWindowDimensions();
  const scale = Math.min(fontScale, 1.3);
  const type = tokens.typography[variant];

  return (
    <NativeText
      {...props}
      allowFontScaling={false}
      style={[
        style,
        {
          color: tokens.colors[tone],
          fontFamily: type.fontFamily,
          fontSize: type.fontSize * scale,
          lineHeight: type.lineHeight * scale,
        },
      ]}
    />
  );
}
