import { Box, Crosshair, Package, Sparkles, type LucideIcon } from "lucide-react";

import type { SectionSlug } from "@/lib/sections";

const ICONS: Record<SectionSlug, LucideIcon> = {
  "3d": Box,
  "aim-drag": Crosshair,
  obb: Package,
  more: Sparkles,
};

export function SectionIcon({ slug, className }: { slug: SectionSlug; className?: string }) {
  const Icon = ICONS[slug];
  return <Icon className={className} aria-hidden="true" />;
}
