import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";

// The browser's Supabase Auth session. `isPending` stays true until the stored
// session has been read, so pages don't flash the signed-out state.
export function useSession(): { data: Session | null; isPending: boolean } {
  const [session, setSession] = useState<Session | null>(null);
  const [isPending, setIsPending] = useState(true);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setIsPending(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return { data: session, isPending };
}
