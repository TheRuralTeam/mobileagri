import React from "react";
import {
  Apple,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  ChartColumn,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  CircleX,
  Citrus,
  Clipboard,
  CloudOff,
  Clock,
  Coffee,
  Copy,
  Circle,
  CreditCard,
  Droplet,
  Egg,
  Eye,
  EyeOff,
  File,
  Fish,
  FlaskConical,
  Heart,
  Home,
  Image,
  Info,
  KeyRound,
  Layers,
  LayoutGrid,
  Leaf,
  List,
  LocateFixed,
  Lock,
  LogOut,
  Mail,
  Map,
  MapPin,
  Maximize2,
  Minus,
  MessageCircle,
  Navigation,
  Package,
  Pencil,
  Phone,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Send,
  Settings,
  Share2,
  Shield,
  ShoppingCart,
  SlidersHorizontal,
  Smartphone,
  Sprout,
  Star,
  Tractor,
  Trash2,
  TrendingUp,
  Truck,
  Utensils,
  UserRound,
  Users,
  Wine,
  X,
  type LucideIcon,
} from "lucide-react-native";

import { tokens } from "../theme";

export type IconName =
  | "leaf"
  | "farmer"
  | "check-circle"
  | "map"
  | "image"
  | "chevron-left"
  | "chevron-right"
  | "heart"
  | "message"
  | "phone"
  | "cart"
  | "send"
  | "close"
  | "pin"
  | "navigation"
  | "home"
  | "user"
  | "plus"
  | "file"
  | "truck"
  | "minus"
  | "check"
  | "clock"
  | "circle"
  | "shield"
  | "arrow-right"
  | "share"
  | "flask"
  | "card"
  | "smartphone"
  | "lock"
  | "grid"
  | "search"
  | "bell"
  | "chevron-down"
  | "apple"
  | "citrus"
  | "layers"
  | "fish"
  | "utensils"
  | "egg"
  | "coffee"
  | "droplet"
  | "wine"
  | "sprout"
  | "close-circle"
  | "sliders"
  | "trending-up"
  | "arrow-down"
  | "arrow-up"
  | "package"
  | "users"
  | "alert-circle"
  | "arrow-left"
  | "settings"
  | "log-out"
  | "camera"
  | "mail"
  | "edit"
  | "receipt"
  | "copy"
  | "clipboard"
  | "bar-chart"
  | "star"
  | "eye"
  | "eye-off"
  | "key"
  | "trash"
  | "info"
  | "refresh"
  | "locate"
  | "list"
  | "maximize"
  | "cloud-off"
  | "arrow-back"
  | "arrow-forward"
  | "search-outline"
  | "add"
  | "add-circle-outline"
  | "chevron-forward"
  | "person-add-outline"
  | "chatbubbles-outline"
  | "checkmark-circle"
  | "checkmark-circle-outline"
  | "checkmark"
  | "trash-outline"
  | "location-outline"
  | "business-outline"
  | "cube-outline"
  | "car-outline"
  | "call-outline"
  | "document-text-outline"
  | "nutrition-outline"
  | "leaf-outline"
  | "chevron-back"
  | "cloud-upload-outline"
  | "person-outline"
  | "person-remove-outline"
  | "chatbubble-ellipses-outline"
  | "person-circle-outline"
  | "refresh-outline"
  | "flask-outline"
  | "wallet-outline"
  | "cart-outline"
  | "briefcase-outline"
  | "home-outline"
  | "map-outline"
  | "document-attach-outline"
  | "download-outline"
  | "attach-outline"
  | "people-outline"
  | "information-circle-outline"
  | "card-outline"
  | "receipt-outline"
  | "chevron-up"
  | "time-outline"
  | "calendar-outline"
  | "ribbon-outline";

export type IconTone = keyof typeof tokens.colors | "inverse";

type Props = {
  name: IconName;
  size?: number;
  tone?: IconTone;
  color?: string;
  filled?: boolean;
  strokeWidth?: number;
};

const ICONS: Record<IconName, LucideIcon> = {
  leaf: Leaf,
  farmer: Tractor,
  "check-circle": CircleCheck,
  map: Map,
  image: Image,
  "chevron-left": ChevronLeft,
  "chevron-right": ChevronRight,
  heart: Heart,
  message: MessageCircle,
  phone: Phone,
  cart: ShoppingCart,
  send: Send,
  close: X,
  pin: MapPin,
  navigation: Navigation,
  home: Home,
  user: UserRound,
  plus: Plus,
  file: File,
  truck: Truck,
  minus: Minus,
  check: Check,
  clock: Clock,
  circle: Circle,
  shield: Shield,
  "arrow-right": ArrowRight,
  share: Share2,
  flask: FlaskConical,
  card: CreditCard,
  smartphone: Smartphone,
  lock: Lock,
  grid: LayoutGrid,
  search: Search,
  bell: Bell,
  "chevron-down": ChevronDown,
  apple: Apple,
  citrus: Citrus,
  layers: Layers,
  fish: Fish,
  utensils: Utensils,
  egg: Egg,
  coffee: Coffee,
  droplet: Droplet,
  wine: Wine,
  sprout: Sprout,
  "close-circle": CircleX,
  sliders: SlidersHorizontal,
  "trending-up": TrendingUp,
  "arrow-down": ArrowDown,
  "arrow-up": ArrowUp,
  package: Package,
  users: Users,
  "alert-circle": CircleAlert,
  "arrow-left": ArrowLeft,
  settings: Settings,
  "log-out": LogOut,
  camera: Camera,
  mail: Mail,
  edit: Pencil,
  receipt: Receipt,
  copy: Copy,
  clipboard: Clipboard,
  "bar-chart": ChartColumn,
  star: Star,
  eye: Eye,
  "eye-off": EyeOff,
  key: KeyRound,
  trash: Trash2,
  info: Info,
  refresh: RefreshCw,
  locate: LocateFixed,
  list: List,
  maximize: Maximize2,
  "cloud-off": CloudOff,
  "arrow-back": ArrowLeft,
  "arrow-forward": ArrowRight,
  "search-outline": Search,
  add: Plus,
  "add-circle-outline": Plus,
  "chevron-forward": ChevronRight,
  "person-add-outline": Users,
  "chatbubbles-outline": MessageCircle,
  "checkmark-circle": CircleCheck,
  "checkmark-circle-outline": CircleCheck,
  checkmark: Check,
  "trash-outline": Trash2,
  "location-outline": MapPin,
  "business-outline": Home,
  "cube-outline": Package,
  "car-outline": Truck,
  "call-outline": Phone,
  "document-text-outline": File,
  "nutrition-outline": Apple,
  "leaf-outline": Leaf,
  "chevron-back": ChevronLeft,
  "cloud-upload-outline": File,
  "person-outline": UserRound,
  "person-remove-outline": UserRound,
  "chatbubble-ellipses-outline": MessageCircle,
  "person-circle-outline": UserRound,
  "refresh-outline": RefreshCw,
  "flask-outline": FlaskConical,
  "wallet-outline": CreditCard,
  "cart-outline": ShoppingCart,
  "briefcase-outline": Layers,
  "home-outline": Home,
  "map-outline": Map,
  "document-attach-outline": File,
  "download-outline": ArrowDown,
  "attach-outline": File,
  "people-outline": Users,
  "information-circle-outline": Info,
  "card-outline": CreditCard,
  "receipt-outline": Receipt,
  "chevron-up": ChevronUp,
  "time-outline": Clock,
  "calendar-outline": Clipboard,
  "ribbon-outline": Star,
};

const TONE_COLORS: Record<IconTone, string> = {
  ...tokens.colors,
  inverse: tokens.colors.surface,
};

export default function Icon({
  name,
  size = tokens.icons.defaultSize,
  tone = "text",
  color,
  filled = false,
  strokeWidth = tokens.icons.strokeWidth,
}: Props) {
  const LucideIcon = ICONS[name];
  const iconColor = color ?? TONE_COLORS[tone];

  return (
    <LucideIcon
      size={size}
      color={iconColor}
      strokeWidth={strokeWidth}
      fill={filled ? iconColor : "none"}
    />
  );
}
