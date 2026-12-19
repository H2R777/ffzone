export const SECTION_SLUGS = ["3d", "aim-drag", "obb", "more"] as const;
export type SectionSlug = (typeof SECTION_SLUGS)[number];

export type SectionInfo = {
  slug: SectionSlug;
  label: string;
  tagline: string;
};

export const SECTIONS: readonly SectionInfo[] = [
  { slug: "3d", label: "3D", tagline: "ملفات ثلاثية الأبعاد وسكنات" },
  { slug: "aim-drag", label: "Aim Drag", tagline: "إعدادات السحب والتصويب" },
  { slug: "obb", label: "OBB", tagline: "ملفات OBB جاهزة" },
  { slug: "more", label: "More", tagline: "ملفات أخرى متنوعة" },
];

export function isSectionSlug(value: string): value is SectionSlug {
  return (SECTION_SLUGS as readonly string[]).includes(value);
}

export function getSection(slug: string): SectionInfo | undefined {
  return SECTIONS.find((section) => section.slug === slug);
}
