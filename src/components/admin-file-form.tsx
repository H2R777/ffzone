import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { AdminFile, FileFormValues } from "@/lib/admin-files";
import { formatBytes } from "@/lib/format";
import { SECTIONS, isSectionSlug, type SectionSlug } from "@/lib/sections";

type Props = {
  current: AdminFile | null;
  pending: boolean;
  onSubmit: (values: FileFormValues) => void;
};

export function AdminFileForm({ current, pending, onSubmit }: Props) {
  const [section, setSection] = useState<SectionSlug>(
    current && isSectionSlug(current.section) ? current.section : "3d",
  );
  const [name, setName] = useState(current?.name ?? "");
  const [description, setDescription] = useState(current?.description ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [image, setImage] = useState<File | null>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit({ section, name: name.trim(), description: description.trim(), file, image });
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="file-section">القسم</Label>
        <Select
          value={section}
          onValueChange={(value) => {
            if (isSectionSlug(value)) setSection(value);
          }}
        >
          <SelectTrigger id="file-section" dir="ltr">
            <SelectValue />
          </SelectTrigger>
          <SelectContent dir="ltr">
            {SECTIONS.map((item) => (
              <SelectItem key={item.slug} value={item.slug}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="file-name">الاسم</Label>
        <Input
          id="file-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          maxLength={120}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="file-description">وصف قصير</Label>
        <Textarea
          id="file-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={3}
          maxLength={300}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="file-upload">{current ? "تبديل الملف (اختياري)" : "الملف"}</Label>
        <Input
          id="file-upload"
          type="file"
          required={!current}
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
        <p className="text-xs text-muted-foreground">
          {file ? (
            <span dir="ltr">{formatBytes(file.size)}</span>
          ) : current ? (
            <>
              الملف الحالي: <span dir="ltr">{current.file_name}</span>
            </>
          ) : (
            "الحد الأقصى 2 GB"
          )}
        </p>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="file-image">{current ? "تبديل الصورة (اختياري)" : "الصورة"}</Label>
        <Input
          id="file-image"
          type="file"
          accept="image/*"
          onChange={(event) => setImage(event.target.files?.[0] ?? null)}
        />
      </div>
      <Button type="submit" size="lg" disabled={pending} className="h-11 text-base font-semibold">
        {pending && <Loader2 className="animate-spin" />}
        {pending ? "جارٍ الرفع…" : current ? "حفظ التعديلات" : "رفع الملف"}
      </Button>
    </form>
  );
}
