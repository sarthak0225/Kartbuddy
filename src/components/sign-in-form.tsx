"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  Store,
  UserRoundCog,
} from "lucide-react";
import { loginAction, type LoginState } from "@/app/login/actions";
import type { DemoAccount } from "@/lib/auth/demo";
import { roleLabels } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";

const initialState: LoginState = { error: null };

export function SignInForm({
  demoAccounts,
  next,
}: {
  demoAccounts: DemoAccount[];
  next: string;
}) {
  const [state, formAction] = useActionState(loginAction, initialState);
  const [pin, setPin] = useState("");
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <form action={formAction} className="mt-7">
        <input type="hidden" name="next" value={next} />
        <label className="block">
          <span className="text-xs font-semibold text-muted">Staff PIN</span>
          <div className="relative mt-1.5">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              name="pin"
              type={visible ? "text" : "password"}
              value={pin}
              onChange={(event) =>
                setPin(event.target.value.replace(/\D/g, "").slice(0, 8))
              }
              required
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              placeholder="••••"
              aria-invalid={state.error ? true : undefined}
              aria-describedby={state.error ? "login-error" : "login-hint"}
              className={cn(
                "w-full rounded-2xl border bg-paper/50 py-3.5 pl-10 pr-12 font-mono text-lg tracking-[0.28em] outline-none transition-colors placeholder:tracking-[0.3em] placeholder:text-muted/50 focus:bg-cream",
                state.error
                  ? "border-rose-300 focus:border-rose-400"
                  : "border-line focus:border-forest/40",
              )}
            />
            <button
              type="button"
              onClick={() => setVisible((value) => !value)}
              className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-paper hover:text-ink"
              aria-label={visible ? "Hide PIN" : "Show PIN"}
            >
              {visible ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          <span id="login-hint" className="mt-1.5 block text-[11px] text-muted">
            4–8 digits. Individual staff accounts replace shared PINs after the
            pilot.
          </span>
        </label>

        {state.error ? (
          <p
            id="login-error"
            role="alert"
            className="mt-3 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs leading-relaxed text-rose-700"
          >
            {state.error}
          </p>
        ) : null}

        <SubmitButton />

        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[10px] text-muted">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3 w-3 text-leaf" /> HttpOnly session
          </span>
          <span className="inline-flex items-center gap-1">
            <Store className="h-3 w-3 text-leaf" /> Store-scoped access
          </span>
          <span className="inline-flex items-center gap-1">
            <UserRoundCog className="h-3 w-3 text-leaf" /> Role permissions
          </span>
        </div>
      </form>

      {demoAccounts.length > 0 ? (
        <div className="mt-7 rounded-2xl border border-dashed border-line bg-paper/50 p-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-leaf">
              Demo access
            </p>
            <span className="rounded-full bg-cream px-2 py-0.5 text-[9px] font-semibold text-muted">
              DEMO_MODE
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            Select a role to fill its demo PIN. Disable with{" "}
            <code className="rounded bg-cream px-1 py-0.5 text-[10px]">
              DEMO_MODE=false
            </code>
            .
          </p>
          <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
            {demoAccounts.map((account) => (
              <button
                key={account.key}
                type="button"
                onClick={() => {
                  setPin(account.pin);
                  setVisible(true);
                }}
                className="flex items-center justify-between gap-2 rounded-xl border border-line/70 bg-cream px-3 py-2 text-left transition-colors hover:border-forest/30 hover:bg-cream"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-semibold">
                    {roleLabels[account.role]}
                  </span>
                  <span className="block truncate text-[10px] text-muted">
                    {account.name}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-[11px] font-bold tracking-wider text-forest">
                  {account.pin}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-5 py-3.5 text-sm font-semibold text-cream transition-all hover:-translate-y-0.5 hover:bg-leaf disabled:cursor-wait disabled:opacity-70"
    >
      {pending ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" /> Checking PIN…
        </>
      ) : (
        <>
          Sign in <ArrowRight className="h-4 w-4" />
        </>
      )}
    </button>
  );
}
