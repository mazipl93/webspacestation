import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import "@/components/admin/newsroom.css";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/user";
import { canAccessCms } from "@/lib/auth/permissions";
import LoginForm from "./LoginForm";
import { SITE_SHORT_NAME, formatPageTitle } from "@/lib/seo/site-title";

export const metadata: Metadata = {
  title: formatPageTitle("Logowanie do panelu", SITE_SHORT_NAME),
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  // Already signed in as CMS admin → straight to the panel.
  const { user } = await getAuthContext();
  if (user && canAccessCms(user.role)) redirect("/admin");

  return (
    <main className="cms-login">
      <section className="cms-login-brand" aria-label="Web Space Station">
        <Image src="/brand/wss-logo-transparent.png" alt="Web Space Station" width={200} height={90} priority className="cms-brand-logo" />
        <a className="cms-photo-credit" href="https://www.eso.org/public/images/eso1804a/">ESO/R. Colombari · CC BY 4.0</a>
      </section>
      <div className="cms-login-panel">
        <h1>Logowanie do redakcji</h1>
        <Suspense fallback={<p role="status">Ładowanie formularza…</p>}>
          <LoginForm />
        </Suspense>
        <Link href="/" className="cms-login-back">Wróć na portal</Link>
      </div>
    </main>
  );
}
