import { Easing } from "react-native";

import tokens from "./tokens.json";

export { tokens };

export const motionEasing = Easing.out(Easing.cubic);

export type ColorToken = keyof typeof tokens.colors;
export type TextVariant = keyof typeof tokens.typography;
