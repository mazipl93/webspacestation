import "server-only";

import { cmsPrisma } from "@/lib/prisma";
import { getCurrentUser as getSupabaseUser } from "@/lib/auth/session";
import {
  resolveDisplayAvatarUrl,
  resolveDisplayName,
} from "@/lib/auth/display-profile";
import { syncAppUserFromSupabase } from "@/lib/server/sync-user-profile";
import type { UserRole } from "@/lib/auth/permissions";

export interface AppUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatarUrl: string | null;
}

/**
 * Maps the current Supabase session → the Prisma User record (matched by
 * email) and returns it with its role. Returns null when there is no session
 * or no matching application user.
 */
function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function getCurrentUser(): Promise<AppUser | null> {
  const supaUser = await getSupabaseUser();
  const rawEmail = supaUser?.email;
  if (!rawEmail) return null;
  const email = normalizeEmail(rawEmail);

  const user = await cmsPrisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, name: true, role: true, avatarUrl: true },
  });
  return user;
}

export interface AuthContext {
  /** True when there is a valid Supabase session. */
  authenticated: boolean;
  /** The Supabase account email, if any (even when no Prisma user exists). */
  email: string | null;
  /** The mapped application user with role, or null if unprovisioned. */
  user: AppUser | null;
  /** Name for UI — Supabase profile first, then Prisma. */
  displayName: string;
  /** Avatar URL — Supabase profile first, then Prisma. */
  avatarUrl: string | null;
}

/**
 * Richer context that distinguishes "not signed in" (→ 401) from
 * "signed in but no app account/role" (→ 403).
 */
export async function getAuthContext({ syncProfile = true } = {}): Promise<AuthContext> {
  const supaUser = await getSupabaseUser();
  const rawEmail = supaUser?.email ?? null;
  if (!rawEmail) {
    return {
      authenticated: false,
      email: null,
      user: null,
      displayName: "Użytkownik",
      avatarUrl: null,
    };
  }
  const email = normalizeEmail(rawEmail);

  let user = await cmsPrisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, name: true, role: true, avatarUrl: true },
  });

  // The staging editorial role only reads identity data; no profile mirroring here.
  if (user && syncProfile && process.env.WSS_CF_STAGING !== "1") {
    await syncAppUserFromSupabase(user.id, supaUser).catch(() => undefined);
    user = await cmsPrisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, name: true, role: true, avatarUrl: true },
    });
  }

  const displayName = resolveDisplayName(supaUser, user?.name, email);
  const avatarUrl = resolveDisplayAvatarUrl(supaUser, user?.avatarUrl);

  return { authenticated: true, email, user, displayName, avatarUrl };
}
