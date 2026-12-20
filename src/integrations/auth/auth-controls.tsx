import type { AuthError } from "@supabase/supabase-js";
import { useState, type FormEvent, type ReactElement } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/integrations/auth/use-session";
import { supabase } from "@/integrations/supabase/client";

type Mode = "sign-in" | "sign-up";

// Keeps "wrong email or password" generic so the form doesn't reveal which
// accounts exist, but passes through problems the user can act on.
function describeAuthError(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials":
    case "user_not_found":
      return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
    case "email_not_confirmed":
      return "يجب تأكيد البريد الإلكتروني أولاً. افتح الرابط المرسل إلى بريدك.";
    case "weak_password":
      return "كلمة المرور ضعيفة. استخدم 8 أحرف على الأقل.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.";
    case "user_already_exists":
    case "email_exists":
      return "تعذّر إنشاء الحساب. جرّب تسجيل الدخول.";
    default:
      return "حدث خطأ غير متوقع. أعد المحاولة.";
  }
}

export function SignInForm(): ReactElement {
  const [mode, setMode] = useState<Mode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === "sign-in") {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) setError(describeAuthError(signInError));
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/admin` },
        });
        if (signUpError) setError(describeAuthError(signUpError));
        else if (!data.session)
          setNotice("تم إنشاء الحساب. افتح رابط التأكيد المرسل إلى بريدك ثم سجّل الدخول.");
      }
    } catch {
      setError("حدث خطأ غير متوقع. أعد المحاولة.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex max-w-sm flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="admin-email">البريد الإلكتروني</Label>
        <Input
          id="admin-email"
          type="email"
          dir="ltr"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="admin-password">كلمة المرور</Label>
        <Input
          id="admin-password"
          type="password"
          dir="ltr"
          autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
          minLength={8}
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>
      {error !== null && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {notice !== null && (
        <p role="status" className="text-sm text-primary">
          {notice}
        </p>
      )}
      <Button type="submit" disabled={pending} className="h-10 font-semibold">
        {pending ? "جارٍ…" : mode === "sign-in" ? "تسجيل الدخول" : "إنشاء حساب"}
      </Button>
      <button
        type="button"
        className="self-start text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        onClick={() => {
          setMode(mode === "sign-in" ? "sign-up" : "sign-in");
          setError(null);
          setNotice(null);
        }}
      >
        {mode === "sign-in" ? "ليس لديك حساب؟ أنشئ حساباً" : "لديك حساب؟ سجّل الدخول"}
      </button>
    </form>
  );
}

// The signed-in user's email with Sign out. Renders nothing while signed out.
export function AccountControls(): ReactElement | null {
  const { data: session } = useSession();
  const [pending, setPending] = useState(false);
  if (!session) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span dir="ltr" className="text-sm text-muted-foreground">
        {session.user.email}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={async () => {
          setPending(true);
          await supabase.auth.signOut();
          setPending(false);
        }}
      >
        تسجيل الخروج
      </Button>
    </div>
  );
}
