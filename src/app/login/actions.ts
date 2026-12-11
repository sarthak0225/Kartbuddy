"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { authAccounts, stores, type AuthRole } from "@/db/schema";
import { verifyPin } from "@/lib/auth/pin";
import { roleHome } from "@/lib/auth/roles";
import {
  clearLoginFailures,
  loginRateLimit,
  recordLoginFailure,
} from "@/lib/auth/rate-limit";
import {
  establishSession,
  getSession,
  recordAuthEvent,
  revokeCurrentSession,
} from "@/lib/auth/session";

export type LoginState = {
  error: string | null;
};

const loginSchema = z.object({
  pin: z
    .string()
    .trim()
    .regex(/^\d{4,8}$/, "Enter your 4–8 digit PIN."),
  next: z.string().optional().default(""),
});

function safeNext(role: AuthRole, next: string): string | null {
  if (!next.startsWith("/") || next.startsWith("//")) return null;

  if (role === "super_admin") {
    return next.startsWith("/super-admin") ? next : null;
  }

  if (role === "owner" || role === "manager") {
    return next.startsWith("/admin") || next.startsWith("/staff")
      ? next
      : null;
  }

  if (role === "stock_associate" || role === "picker") {
    return next.startsWith("/staff") ? next : null;
  }

  return !next.startsWith("/admin") &&
    !next.startsWith("/staff") &&
    !next.startsWith("/super-admin")
    ? next
    : null;
}

async function clientKey() {
  const headerStore = await headers();
  const forwarded = headerStore.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() ?? "local";
}

export async function loginAction(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const key = await clientKey();
  const limit = loginRateLimit(key);
  if (!limit.allowed) {
    return {
      error: `Too many attempts. Try again in ${Math.ceil(
        limit.retryAfterSeconds / 60,
      )} minute${limit.retryAfterSeconds > 60 ? "s" : ""}.`,
    };
  }

  const parsed = loginSchema.safeParse({
    pin: String(formData.get("pin") ?? ""),
    next: String(formData.get("next") ?? ""),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Enter a valid PIN.",
    };
  }

  const candidates = await db
    .select({
      id: authAccounts.id,
      name: authAccounts.name,
      role: authAccounts.role,
      pinHash: authAccounts.pinHash,
      storeId: authAccounts.storeId,
      storeActive: stores.isActive,
    })
    .from(authAccounts)
    .leftJoin(stores, eq(stores.id, authAccounts.storeId))
    .where(eq(authAccounts.isActive, true));

  let matched: (typeof candidates)[number] | null = null;
  for (const candidate of candidates) {
    if (verifyPin(parsed.data.pin, candidate.pinHash)) {
      matched = candidate;
      break;
    }
  }

  if (!matched) {
    recordLoginFailure(key);
    await recordAuthEvent({
      event: "login_failed",
      detail: "Unknown PIN",
    });
    return { error: "That PIN didn’t match an active account." };
  }

  if (matched.storeId && matched.storeActive === false) {
    await recordAuthEvent({
      accountId: matched.id,
      actorName: matched.name,
      event: "login_blocked",
      detail: "Store is suspended",
    });
    return {
      error:
        "This store is temporarily suspended. Contact Kartbuddy support if you need access.",
    };
  }

  clearLoginFailures(key);
  await recordAuthEvent({
    accountId: matched.id,
    actorName: matched.name,
    event: "login_success",
    detail: `Signed in as ${matched.role}`,
  });
  await establishSession(matched.id);

  const destination =
    safeNext(matched.role, parsed.data.next) ?? roleHome(matched.role);
  redirect(destination);
}

export async function logoutAction(): Promise<void> {
  const session = await getSession();
  if (session) {
    await recordAuthEvent({
      accountId: session.accountId,
      actorName: session.name,
      event: "logout",
    });
  }
  await revokeCurrentSession();
  redirect("/login");
}
