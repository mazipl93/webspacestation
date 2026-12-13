"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, LogIn } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  redirectAfterAuth,
  safeRedirectPath,
} from "@/lib/auth/login-redirect";
import { Banner, Button, Field, TextInput } from "@/components/admin/primitives";

export default function LoginForm() {
  const searchParams = useSearchParams();
  const redirectTo = safeRedirectPath(searchParams.get("redirectTo"), "/admin");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    let stage = "configuration";
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const supabase = createClient();
      stage = "auth";
      const { error: signInError } = await Promise.race([
        supabase.auth.signInWithPassword({ email: email.trim(), password }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error("auth-timeout")), 15000);
        }),
      ]);
      if (timer) clearTimeout(timer);
      if (signInError) {
        setError(signInError.message === "Invalid login credentials"
          ? "Nieprawidłowy e-mail lub hasło."
          : "Logowanie przez Supabase nie powiodło się. Spróbuj ponownie.");
        return;
      }

      // Editorial accounts already exist. Never provision a public user on CMS login.
      // Verify the actual server-side role and session before navigation.
      stage = "cms";
      const check = await fetch("/api/auth/cms-check", {
        credentials: "same-origin", cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
      if (check.status === 401) {
        setError("Serwer nie rozpoznał sesji. Odśwież stronę i spróbuj ponownie.");
        return;
      }
      if (check.status === 403) {
        setError("To konto nie ma dostępu do redakcji.");
        return;
      }
      if (check.status !== 204) {
        setError("Nie udało się sprawdzić uprawnień CMS (HTTP " + check.status + ").");
        return;
      }
      redirectAfterAuth(redirectTo);
    } catch {
      setError(stage === "configuration"
        ? "Brakuje poprawnej konfiguracji logowania w tej wersji portalu."
        : stage === "auth"
          ? "Nie udało się połączyć z usługą logowania. Odśwież stronę i spróbuj ponownie."
          : "Nie udało się sprawdzić sesji i uprawnień redakcji. Spróbuj ponownie.");
    } finally {
      if (timer) clearTimeout(timer);
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error ? <Banner tone="error">{error}</Banner> : null}

      <Field label="E-mail" htmlFor="email">
        <TextInput
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          placeholder="redakcja@wss.space"
          onChange={(e) => setEmail(e.target.value)}
        />
      </Field>

      <Field label="Hasło" htmlFor="password">
        <TextInput
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          placeholder="••••••••"
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>

      <Button type="submit" disabled={loading} className="mt-1 w-full">
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Logowanie…
          </>
        ) : (
          <>
            <LogIn className="h-4 w-4" />
            Zaloguj się
          </>
        )}
      </Button>
    </form>
  );
}
