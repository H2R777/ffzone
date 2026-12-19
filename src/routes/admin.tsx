import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Download, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { AdminFileForm } from "@/components/admin-file-form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AccountControls, SignInButtons } from "@/integrations/auth/auth-controls";
import { lovable } from "@/integrations/lovable-client";
import {
  createFile,
  deleteFile,
  isAdmin,
  listAdminFiles,
  updateFile,
  type AdminFile,
  type FileFormValues,
} from "@/lib/admin-files";
import { formatBytes, formatCount } from "@/lib/format";
import { getSection } from "@/lib/sections";

export const Route = createFileRoute("/admin")({
  validateSearch: (search: Record<string, unknown>): { error?: string; error_description?: string } => {
    const error = search["error"];
    const description = search["error_description"];
    return {
      ...(typeof error === "string" ? { error } : {}),
      ...(typeof description === "string" ? { error_description: description } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "لوحة التحكم | FF Zone" },
      { name: "description", content: "لوحة تحكم مدير FF Zone لرفع الملفات وإدارتها." },
      { property: "og:title", content: "لوحة التحكم | FF Zone" },
      { property: "og:description", content: "لوحة تحكم مدير FF Zone لرفع الملفات وإدارتها." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { data: session, isPending } = lovable.auth.useSession();
  const search = Route.useSearch();
  const userId = session?.user.id;

  const adminQuery = useQuery({
    queryKey: ["admin", "is-admin", userId],
    queryFn: () => isAdmin(userId ?? ""),
    enabled: !!userId,
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">لوحة التحكم</h1>
        <AccountControls locale="ar" />
      </div>

      {!session ? (
        isPending ? (
          <p className="mt-10 text-muted-foreground">جارٍ التحقق…</p>
        ) : (
          <div className="mt-8 rounded-2xl border border-border bg-card p-6">
            {search.error && (
              <p role="alert" className="mb-4 text-sm text-destructive">
                لم يكتمل تسجيل الدخول.{" "}
                {search.error === "access_denied"
                  ? "هذا الحساب غير مسموح له."
                  : (search.error_description ?? "")}
              </p>
            )}
            <p className="mb-4 text-muted-foreground">هذه الصفحة خاصة بمدير الموقع فقط.</p>
            <SignInButtons
              locale="ar"
              callbackURL="/admin"
              errorCallbackURL="/admin"
              showSignUp={false}
            />
          </div>
        )
      ) : adminQuery.isPending ? (
        <p className="mt-10 text-muted-foreground">جارٍ التحقق…</p>
      ) : adminQuery.isError ? (
        <p role="alert" className="mt-10 text-destructive">
          تعذّر التحقق من الحساب. أعد تحميل الصفحة.
        </p>
      ) : adminQuery.data ? (
        <AdminFiles />
      ) : (
        <p className="mt-10 rounded-2xl border border-border bg-card p-6 text-muted-foreground">
          هذا الحساب ليس حساب المدير.
        </p>
      )}
    </div>
  );
}

function AdminFiles() {
  const queryClient = useQueryClient();
  const filesQuery = useQuery({ queryKey: ["admin", "files"], queryFn: listAdminFiles });
  const [formTarget, setFormTarget] = useState<AdminFile | "new" | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminFile | null>(null);

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "files"] }),
      queryClient.invalidateQueries({ queryKey: ["files"] }),
    ]);
  };

  const saveMutation = useMutation({
    mutationFn: (values: FileFormValues) =>
      formTarget && formTarget !== "new" ? updateFile(formTarget, values) : createFile(values),
    onSuccess: async () => {
      toast.success(formTarget === "new" ? "تم رفع الملف" : "تم حفظ التعديلات");
      setFormTarget(null);
      await refresh();
    },
    onError: (error: Error) => toast.error(`تعذّر الحفظ: ${error.message}`),
  });

  const deleteMutation = useMutation({
    mutationFn: (file: AdminFile) => deleteFile(file),
    onSuccess: async () => {
      toast.success("تم حذف الملف");
      setDeleteTarget(null);
      await refresh();
    },
    onError: (error: Error) => toast.error(`تعذّر الحذف: ${error.message}`),
  });

  const files = filesQuery.data ?? [];
  const totalDownloads = files.reduce((sum, file) => sum + file.download_count, 0);

  return (
    <div className="mt-8">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">عدد الملفات</p>
          <p className="mt-1 font-display text-3xl font-extrabold">{formatCount(files.length)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-sm text-muted-foreground">مجموع التحميلات</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-flame">
            {formatCount(totalDownloads)}
          </p>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">الملفات</h2>
        <Button onClick={() => setFormTarget("new")} className="h-10 font-semibold">
          <Plus />
          ملف جديد
        </Button>
      </div>

      {filesQuery.isPending ? (
        <p className="mt-6 text-muted-foreground">جارٍ التحميل…</p>
      ) : filesQuery.isError ? (
        <p role="alert" className="mt-6 text-destructive">
          تعذّر تحميل الملفات. أعد تحميل الصفحة.
        </p>
      ) : files.length === 0 ? (
        <p className="ad-stripes mt-6 rounded-2xl border border-dashed border-border px-6 py-12 text-center text-muted-foreground">
          لم ترفع أي ملف بعد. اضغط «ملف جديد» للبدء.
        </p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {files.map((file) => (
            <li
              key={file.id}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-card p-3"
            >
              <div className="size-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                {file.imageUrl && (
                  <img src={file.imageUrl} alt="" loading="lazy" className="size-full object-cover" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold">{file.name}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                  <span dir="ltr" className="font-display text-primary">
                    {getSection(file.section)?.label ?? file.section}
                  </span>
                  <span dir="ltr">{formatBytes(Number(file.size_bytes))}</span>
                  <span className="inline-flex items-center gap-1 text-foreground">
                    <Download className="size-3" aria-hidden="true" />
                    {formatCount(file.download_count)} تحميل
                  </span>
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`تعديل ${file.name}`}
                  onClick={() => setFormTarget(file)}
                >
                  <Pencil />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`حذف ${file.name}`}
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleteTarget(file)}
                >
                  <Trash2 />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={formTarget !== null}
        onOpenChange={(open) => {
          if (!open && !saveMutation.isPending) setFormTarget(null);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
          <DialogHeader className="text-start">
            <DialogTitle className="font-display text-xl">
              {formTarget === "new" ? "ملف جديد" : "تعديل الملف"}
            </DialogTitle>
            <DialogDescription>اختر القسم وأضف الاسم والصورة.</DialogDescription>
          </DialogHeader>
          {formTarget !== null && (
            <AdminFileForm
              key={formTarget === "new" ? "new" : formTarget.id}
              current={formTarget === "new" ? null : formTarget}
              pending={saveMutation.isPending}
              onSubmit={(values) => saveMutation.mutate(values)}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader className="text-start">
            <AlertDialogTitle>حذف «{deleteTarget?.name}»؟</AlertDialogTitle>
            <AlertDialogDescription>
              سيُحذف الملف نهائياً من الموقع ولا يمكن استرجاعه.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (deleteTarget) deleteMutation.mutate(deleteTarget);
              }}
            >
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
