import type { IconName } from "../components/Icon";
import {
  FALLBACK_ACTION,
  ROLE_ACTIONS,
  type RoleAction,
  type UserRole,
} from "../constants/roleActions";

export type MainTabName =
  | "home"
  | "mapa"
  | "historicopagamentos"
  | "profile"
  | "search"
  | "entregas"
  | "rastreamentos"
  | "green-points";

export type RoleTab = {
  name: MainTabName;
  label: string;
  icon: IconName;
};

export type RoleAccess = {
  tabs: readonly RoleTab[];
  action: RoleAction;
};

const accessByRole: Record<UserRole, RoleAccess> = {
  comprador: {
    tabs: [
      { name: "home", label: "Mercado", icon: "home" },
      { name: "mapa", label: "Mapa", icon: "map" },
      { name: "historicopagamentos", label: "Compras", icon: "receipt" },
      { name: "profile", label: "Perfil", icon: "user" },
    ],
    action: {
      ...ROLE_ACTIONS.comprador,
      route: "/fichas-recebimento",
      label: "Nova ficha",
    },
  },
  agricultor: {
    tabs: [
      { name: "home", label: "Início", icon: "home" },
      { name: "search", label: "Mercado", icon: "search" },
      { name: "historicopagamentos", label: "Histórico", icon: "receipt" },
      { name: "profile", label: "Perfil", icon: "user" },
    ],
    action: ROLE_ACTIONS.agricultor,
  },
  motorista: {
    tabs: [
      { name: "entregas", label: "Cargas", icon: "truck" },
      { name: "rastreamentos", label: "Entregas", icon: "navigation" },
      { name: "historicopagamentos", label: "Ganhos", icon: "receipt" },
      { name: "profile", label: "Perfil", icon: "user" },
    ],
    action: ROLE_ACTIONS.motorista,
  },
  agente: {
    tabs: [
      { name: "green-points", label: "Pontos", icon: "leaf" },
      { name: "home", label: "Início", icon: "home" },
      { name: "mapa", label: "Mapa", icon: "map" },
      { name: "profile", label: "Perfil", icon: "user" },
    ],
    action: ROLE_ACTIONS.agente,
  },
};

const guestAccess: RoleAccess = {
  tabs: [
    { name: "home", label: "Mercado", icon: "home" },
    { name: "mapa", label: "Mapa", icon: "map" },
  ],
  action: {
    ...FALLBACK_ACTION,
    route: "/register",
    icon: "user",
    label: "Criar conta",
  },
};

export function getRoleAccess(
  role: UserRole | null,
  isGuest: boolean,
): RoleAccess {
  if (isGuest || !role) return guestAccess;
  return accessByRole[role];
}
