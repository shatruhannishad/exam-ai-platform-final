import {
  GraduationCap, BookOpen, Dumbbell, Brain, Map, Lightbulb, Archive,
  Newspaper, ClipboardList, Scroll, Languages, Trophy, Target, Activity,
  Shield, Users, Star, FileText, Clock, Lock, ChevronRight, Layers,
  BarChart2, Type, Zap, Flame, Award, Leaf,
  Landmark, Train, Swords, MapPin,
} from "lucide-react";
import type { LucideProps } from "lucide-react";

const ICON_MAP: Record<string, React.ComponentType<LucideProps>> = {
  GraduationCap,
  BookOpen,
  Dumbbell,
  Brain,
  Map,
  Lightbulb,
  Archive,
  Newspaper,
  ClipboardList,
  Scroll,
  Languages,
  Trophy,
  Target,
  Activity,
  Shield,
  Users,
  Star,
  FileText,
  Clock,
  Lock,
  ChevronRight,
  Layers,
  BarChart2,
  Type,
  Zap,
  Flame,
  Award,
  Leaf,
  Landmark,
  Train,
  Swords,
  MapPin,
};

interface CategoryIconProps extends LucideProps {
  name: string;
  fallback?: string;
}

export function CategoryIcon({ name, fallback, ...props }: CategoryIconProps) {
  const IconComp = ICON_MAP[name];
  if (IconComp) return <IconComp {...props} />;
  return <span className="font-bold text-sm leading-none">{fallback ?? name.charAt(0)}</span>;
}

export function getLucideIcon(name: string): React.ComponentType<LucideProps> | null {
  return ICON_MAP[name] ?? null;
}
