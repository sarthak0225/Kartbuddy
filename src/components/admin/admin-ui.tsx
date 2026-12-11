import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-leaf">
          {eyebrow}
        </p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">{title}</h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function AdminStat({
  label,
  value,
  hint,
  icon,
  tone = "forest",
  href,
}: {
  label: string;
  value: string;
  hint?: string;
  icon: ReactNode;
  tone?: "forest" | "emerald" | "sky" | "amber" | "rose" | "stone";
  href?: string;
}) {
  const tones = {
    forest: "bg-forest/10 text-forest",
    emerald: "bg-emerald-50 text-emerald-700",
    sky: "bg-sky-50 text-sky-700",
    amber: "bg-amber-50 text-amber-700",
    rose: "bg-rose-50 text-rose-700",
    stone: "bg-stone-100 text-stone-600",
  };

  const body = (
    <div className="rounded-3xl border border-line bg-cream p-4 transition-all hover:border-forest/20 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "grid h-9 w-9 place-items-center rounded-xl",
            tones[tone],
          )}
        >
          {icon}
        </span>
        {hint ? (
          <span className="text-right text-[9px] leading-tight text-muted">
            {hint}
          </span>
        ) : null}
      </div>
      <p className="mt-3 font-display text-2xl font-semibold sm:text-3xl">
        {value}
      </p>
      <p className="mt-0.5 text-xs font-medium text-muted">{label}</p>
    </div>
  );

  return href ? <Link href={href}>{body}</Link> : body;
}

export function EmptyState({
  title,
  body,
  action,
  icon,
}: {
  title: string;
  body: string;
  action?: { href: string; label: string };
  icon?: ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-dashed border-line bg-cream/60 px-6 py-14 text-center">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-lime/50 text-forest">
        {icon ?? <Inbox className="h-6 w-6" />}
      </span>
      <h2 className="mt-4 text-xl font-semibold">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
        {body}
      </p>
      {action ? (
        <Link
          href={action.href}
          className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2.5 text-sm font-semibold text-cream hover:bg-leaf"
        >
          {action.label} <ArrowRight className="h-4 w-4" />
        </Link>
      ) : null}
    </div>
  );
}

export function SectionCard({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-3xl border border-line bg-cream",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/70 px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold">{title}</h2>
          {description ? (
            <p className="mt-0.5 text-[11px] text-muted">{description}</p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function StatusPill({
  children,
  tone = "stone",
}: {
  children: ReactNode;
  tone?: "emerald" | "amber" | "rose" | "sky" | "stone" | "forest";
}) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    amber: "bg-amber-50 text-amber-800 ring-amber-200",
    rose: "bg-rose-50 text-rose-700 ring-rose-200",
    sky: "bg-sky-50 text-sky-700 ring-sky-200",
    stone: "bg-stone-100 text-stone-600 ring-stone-200",
    forest: "bg-lime/40 text-forest ring-forest/15",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ring-1 ring-inset",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}
