import {
  CircleCheck,
  Columns3,
  List,
  SlidersHorizontal,
  Trash2,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { NavKey } from "@/lib/nav";

export const NAV_ICON: Record<NavKey, LucideIcon> = {
  board: Columns3,
  list: List,
  my: CircleCheck,
  members: Users,
  trash: Trash2,
  settings: SlidersHorizontal,
};
