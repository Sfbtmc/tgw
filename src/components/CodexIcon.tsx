import {
  Award,
  BookOpen,
  Compass,
  Feather,
  Flag,
  Flame,
  FlaskConical,
  Gem,
  Grid2x2,
  Hammer,
  Landmark,
  Map as MapIcon,
  Music,
  Scale,
  Shield,
  ShieldCheck,
  Skull,
  Sparkles,
  Sun,
  Sword,
  Swords,
  TrendingUp,
  UserCheck,
  Users,
  Utensils,
  Volume2,
  Zap,
  type LucideIcon,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  BookOpen,
  Swords,
  Sparkles,
  Scale,
  Compass,
  Shield,
  Users,
  TrendingUp,
  Hammer,
  Sun,
  Flame,
  Feather,
  Award,
  Grid: Grid2x2,
  Music,
  Volume2,
  Zap,
  Map: MapIcon,
  Landmark,
  Flag,
  UserCheck,
  Skull,
  Sword,
  ShieldCheck,
  Gem,
  FlaskConical,
  Utensils,
};

export function CodexIcon({
  name,
  size = 18,
}: {
  name?: string;
  size?: number;
}) {
  const Icon = (name && ICON_MAP[name]) || BookOpen;
  return <Icon size={size} strokeWidth={1.9} />;
}
