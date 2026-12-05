import type { IconName } from "../components/Icon";

export type ProductCategory = {
  id: string;
  label: string;
  color: string;
  icon: IconName;
};

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  {
    id: "cereais",
    label: "Cereais",
    color: "#D97706",
    icon: "leaf",
  },
  {
    id: "leguminosas",
    label: "Leguminosas",
    color: "#15803D",
    icon: "sprout",
  },
  {
    id: "horticolas",
    label: "Hortícolas",
    color: "#16A34A",
    icon: "leaf",
  },
  {
    id: "frutas",
    label: "Frutas",
    color: "#EA580C",
    icon: "apple",
  },
  {
    id: "tuberculos",
    label: "Tubérculos",
    color: "#92400E",
    icon: "circle",
  },
  {
    id: "carne",
    label: "Carne",
    color: "#B91C1C",
    icon: "utensils",
  },
  {
    id: "pescado",
    label: "Pescado",
    color: "#0369A1",
    icon: "fish",
  },
  {
    id: "aves",
    label: "Aves",
    color: "#7C3AED",
    icon: "egg",
  },
  {
    id: "lacteos",
    label: "Lácteos",
    color: "#2563EB",
    icon: "droplet",
  },
  {
    id: "processados",
    label: "Processados",
    color: "#B45309",
    icon: "package",
  },
  {
    id: "outros",
    label: "Outros",
    color: "#6B7280",
    icon: "grid",
  },
];

export default PRODUCT_CATEGORIES;
