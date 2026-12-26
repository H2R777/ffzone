// Browser-side file management for the signed-in admin. Database and storage rules
// only let an admin account through.
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

import { isDownloadLink, mbToBytes } from "./download-link";
import type { SectionSlug } from "./sections";

// Allowed file extensions for uploads — restrict to game-related file types only
const ALLOWED_FILE_EXTENSIONS = new Set([
  ".zip",
  ".apk",
  ".obb",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
]);

// Allowed MIME types for uploads
const ALLOWED_MIME_TYPES = new Set([
  "application/zip",
  "application/vnd.android.package-archive",
  "application/octet-stream", // OBB files
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "video/mp4",
]);

export type AdminFile = Database["public"]["Tables"]["files"]["Row"] & {
  imageUrl: string | null;
};

export type FileFormValues = {
  section: SectionSlug;
  name: string;
  description: string;
  link: string;
  sizeMb: number;
  file: File | null;
  image: File | null;
};

// Returns the lowercase extension (".zip") or "" when the name has none.
export function fileExtension(filename: string): string {
  const match = /\.([A-Za-z0-9]{1,10})$/.exec(filename);
  return match?.[1] ? `.${match[1].toLowerCase()}` : "";
}

function isAllowedFileExtension(filename: string): boolean {
  return ALLOWED_FILE_EXTENSIONS.has(fileExtension(filename));
}

// Browsers often send an empty MIME type for .obb files, so the extension decides then.
function isAllowedMimeType(mimeType: string, filename: string): boolean {
  if (!mimeType) return isAllowedFileExtension(filename);
  return ALLOWED_MIME_TYPES.has(mimeType.toLowerCase());
}

function storageKey(file: File): string {
  if (!isAllowedFileExtension(file.name)) {
    throw new Error("نوع الملف غير مسموح به. الصوتيات والصور فقط مسموح بها للرفع.");
  }
  return `${crypto.randomUUID()}${fileExtension(file.name)}`;
}

async function upload(bucket: "downloads" | "file-images", file: File): Promise<string> {
  if (!isAllowedMimeType(file.type, file.name)) {
    throw new Error("نوع الملف غير مسموح به. يرجى رفع صور أو ملفات مضغوطة فقط.");
  }
  const path = storageKey(file);
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, file, { contentType: file.type || "application/octet-stream" });
  if (error) throw new Error(error.message);
  return path;
}

async function removeObject(bucket: "downloads" | "file-images", path: string | null) {
  if (!path) return;
  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) console.error("Could not remove old upload", error);
}

export async function isAdmin(userId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error) throw new Error(error.message);
  return data === true;
}

export async function listAdminFiles(): Promise<AdminFile[]> {
  const { data, error } = await supabase
    .from("files")
    .select("*")
    .order("created_at", { ascending: false })
    .order("id")
    .limit(1000);
  if (error) throw new Error(error.message);

  const paths = data.flatMap((row) => (row.image_path ? [row.image_path] : []));
  const urlByPath = new Map<string, string>();
  if (paths.length > 0) {
    const { data: signed } = await supabase.storage
      .from("file-images")
      .createSignedUrls(paths, 60 * 60);
    for (const item of signed ?? []) {
      if (item.path && item.signedUrl) urlByPath.set(item.path, item.signedUrl);
    }
  }
  return data.map((row) => ({
    ...row,
    imageUrl: row.image_path ? (urlByPath.get(row.image_path) ?? null) : null,
  }));
}

function checkedLink(values: FileFormValues): string | null {
  const link = values.link.trim();
  if (!link) return null;
  if (!isDownloadLink(link)) throw new Error("الرابط يجب أن يبدأ بـ https://");
  return link;
}

export async function createFile(values: FileFormValues): Promise<void> {
  const link = checkedLink(values);
  if (!link && !values.file) throw new Error("أضف رابط التحميل أو اختر ملفاً");
  const filePath = !link && values.file ? await upload("downloads", values.file) : null;
  const imagePath = values.image ? await upload("file-images", values.image) : null;
  const { error } = await supabase.from("files").insert({
    section: values.section,
    name: values.name,
    description: values.description,
    external_url: link,
    file_path: filePath,
    file_name: link ? null : (values.file?.name ?? null),
    size_bytes: link ? mbToBytes(values.sizeMb) : (values.file?.size ?? 0),
    image_path: imagePath,
  });
  if (error) {
    await removeObject("downloads", filePath);
    await removeObject("file-images", imagePath);
    throw new Error(error.message);
  }
}

export async function updateFile(current: AdminFile, values: FileFormValues): Promise<void> {
  const link = checkedLink(values);
  const filePath = !link && values.file ? await upload("downloads", values.file) : null;
  const imagePath = values.image ? await upload("file-images", values.image) : null;
  const { data: updated, error } = await supabase
    .from("files")
    .update({
      section: values.section,
      name: values.name,
      description: values.description,
      updated_at: new Date().toISOString(),
      ...(link
        ? {
            external_url: link,
            file_path: null,
            file_name: null,
            size_bytes: mbToBytes(values.sizeMb),
          }
        : values.file && filePath
          ? {
              external_url: null,
              file_path: filePath,
              file_name: values.file.name,
              size_bytes: values.file.size,
            }
          : {}),
      ...(imagePath ? { image_path: imagePath } : {}),
    })
    .eq("id", current.id)
    .select("id");
  // A change the rules refuse comes back as zero rows, not as an error.
  const failure = error?.message ?? ((updated ?? []).length === 0 ? "غير مسموح" : null);
  if (failure) {
    await removeObject("downloads", filePath);
    await removeObject("file-images", imagePath);
    throw new Error(failure);
  }
  if (link || filePath) await removeObject("downloads", current.file_path);
  if (imagePath) await removeObject("file-images", current.image_path);
}

export async function deleteFile(current: AdminFile): Promise<void> {
  const { data: deleted, error } = await supabase
    .from("files")
    .delete()
    .eq("id", current.id)
    .select("id");
  if (error) throw new Error(error.message);
  if (deleted.length === 0) throw new Error("غير مسموح");
  await removeObject("downloads", current.file_path);
  await removeObject("file-images", current.image_path);
}
