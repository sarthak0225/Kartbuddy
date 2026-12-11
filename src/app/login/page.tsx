import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  ClipboardCheck,
  ScanLine,
  ShieldCheck,
  Store,
} from "lucide-react";
import { KartbuddyMark } from "@/components/logo";
import { SignInForm } from "@/components/sign-in-form";
import { demoModeEnabled, getDemoAccounts } from "@/lib/auth/demo";
import { roleHome } from "@/lib/auth/roles";
import { getSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getSession();
  if (session) redirect(roleHome(session.role));

  const params = await searchParams;
  const next = params.next?.startsWith("/") ? params.next : "";
  const demoAccounts = demoModeEnabled() ? getDemoAccounts() : [];

  return (
    <main className="grid min-h-screen bg-paper lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-forest px-12 py-12 text-cream lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 opacity-[0.14] paper-dots" />
        <div className="relative">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5"
            aria-label="Kartbuddy home"
          >
            <KartbuddyMark className="h-10 w-10" />
            <span className="font-display text-2xl font-semibold">
              Kartbuddy
            </span>
          </Link>
          <p className="mt-16 max-w-md font-display text-4xl font-semibold leading-[1.15]">
            The store floor and the back office, finally in one place.
          </p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-cream/65">
            Verified shelf checks, pickup operations, catalogue controls and
            store-level audit trails — all behind one staff session.
          </p>
        </div>

        <div className="relative space-y-3">
          {[
            {
              icon: ShieldCheck,
              title: "Role-aware access",
              body: "Owners, managers, stock associates and pickers get only what their job needs.",
            },
            {
              icon: ScanLine,
              title: "One operational surface",
              body: "Scan pickups, refresh aisles, manage stock and review the store from the same workspace.",
            },
            {
              icon: ClipboardCheck,
              title: "Every action is attributable",
              body: "Stock changes, payments and handovers carry a name and a timestamp.",
            },
          ].map((row) => (
            <div key={row.title} className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-lime/15 text-lime">
                <row.icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs font-semibold">{row.title}</p>
                <p className="mt-0.5 max-w-sm text-[11px] leading-relaxed text-cream/55">
                  {row.body}
                </p>
              </div>
            </div>
          ))}
        </div>

        <p className="relative text-[11px] text-cream/35">
          Kartbuddy pilot · FreshMart, Koramangala
        </p>
      </section>

      <section className="flex flex-col px-5 py-8 sm:px-10 sm:py-10">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-forest"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to storefront
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-cream px-2.5 py-1 text-[10px] font-semibold text-muted">
            <Store className="h-3 w-3 text-leaf" /> FreshMart
          </span>
        </div>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <div className="lg:hidden">
            <Link href="/" className="inline-flex items-center gap-2">
              <KartbuddyMark className="h-9 w-9" />
              <span className="font-display text-xl font-semibold">
                Kartbuddy
              </span>
            </Link>
          </div>

          <p className="mt-8 text-[11px] font-bold uppercase tracking-[0.22em] text-leaf lg:mt-0">
            Staff access
          </p>
          <h1 className="mt-2 text-3xl font-semibold leading-tight sm:text-4xl">
            Welcome back.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Enter your PIN to open the store workspace. Your session stays
            limited to your role and store.
          </p>

          <SignInForm demoAccounts={demoAccounts} next={next} />
        </div>

        <p className="mx-auto max-w-sm border-t border-line/70 pt-4 text-[10px] leading-relaxed text-muted">
          Forgot your PIN? Ask the store owner or a Kartbuddy platform admin to
          reset it. Sessions expire automatically.
        </p>
      </section>
    </main>
  );
}
