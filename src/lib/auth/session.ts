import "server-only";

import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, desc, eq, gt, inArray } from "drizzle-orm";
import { createHash, randomBytes } from "node:crypto";
import { db } from "@/db";
import {
  authAccounts,
  authEvents,
  authSessions,
  orgs,
  stores,
  type AuthAccountKind,
  type AuthRole,
} from "@/db/schema";
import { canAccess, roleHome } from "@/lib/auth/roles";

const SESSION_COOKIE = "kb_session";
const SESSION_TTL_MS =
  Math.max(1, Number(process.env.SESSION_TTL_HOURS ?? 12)) * 60 * 60 * 1000;
const MAX_SESSIONS_PER_ACCOUNT = 5;

export type SessionAccount = {
  accountId: string;
  kind: AuthAccountKind;
  name: string;
  role: AuthRole;
  staffId: string | null;
  orgId: string | null;
  orgName: string | null;
  storeId: string | null;
  storeName: string | null;
  storeLocality: string | null;
  email: string | null;
  phone: string | null;
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function sessionCookieOptions(expires: Date) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    expires,
  };
}

async function requestMeta() {
  const headerStore = await headers();
  const forwarded = headerStore.get("x-forwarded-for");
  return {
    ip: forwarded?.split(",")[0]?.trim() ?? headerStore.get("x-real-ip"),
    userAgent: headerStore.get("user-agent")?.slice(0, 400) ?? null,
  };
}

async function lookupSession(token: string): Promise<SessionAccount | null> {
  const [row] = await db
    .select({
      sessionId: authSessions.id,
      accountId: authAccounts.id,
      kind: authAccounts.kind,
      name: authAccounts.name,
      role: authAccounts.role,
      staffId: authAccounts.staffId,
      orgId: authAccounts.orgId,
      storeId: authAccounts.storeId,
      email: authAccounts.email,
      phone: authAccounts.phone,
      accountActive: authAccounts.isActive,
      storeName: stores.name,
      storeLocality: stores.locality,
      storeActive: stores.isActive,
      storeOrgId: stores.orgId,
      orgName: orgs.name,
    })
    .from(authSessions)
    .innerJoin(authAccounts, eq(authAccounts.id, authSessions.accountId))
    .leftJoin(stores, eq(stores.id, authAccounts.storeId))
    .leftJoin(orgs, eq(orgs.id, authAccounts.orgId))
    .where(
      and(
        eq(authSessions.tokenHash, hashToken(token)),
        gt(authSessions.expiresAt, new Date()),
      ),
    )
    .limit(1);

  if (!row || !row.accountActive) return null;
  if (row.storeId && !row.storeActive) {
    return null;
  }

  return {
    accountId: row.accountId,
    kind: row.kind,
    name: row.name,
    role: row.role,
    staffId: row.staffId,
    orgId: row.orgId ?? row.storeOrgId,
    orgName: row.orgName,
    storeId: row.storeId,
    storeName: row.storeName,
    storeLocality: row.storeLocality,
    email: row.email,
    phone: row.phone,
  };
}

export const getSession = cache(async (): Promise<SessionAccount | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return lookupSession(token);
});

export async function getSessionForRole(
  allowed: readonly AuthRole[],
): Promise<SessionAccount | null> {
  const session = await getSession();
  if (!session || !canAccess(session.role, allowed)) return null;
  return session;
}

export async function requireSession(): Promise<SessionAccount> {
  const session = await getSession();
  if (!session || !session.storeId) {
    redirect("/login");
  }
  return session;
}

export async function requireRole(
  allowed: readonly AuthRole[],
): Promise<SessionAccount> {
  const session = await getSession();
  if (!session) redirect("/login");

  if (!canAccess(session.role, allowed)) {
    redirect(roleHome(session.role));
  }

  return session;
}

export async function requireStoreRole(
  allowed: readonly AuthRole[],
): Promise<SessionAccount & { storeId: string }> {
  const session = await requireRole(allowed);
  if (!session.storeId) redirect("/login");
  return { ...session, storeId: session.storeId };
}

export async function requireSuperAdmin(): Promise<SessionAccount> {
  return requireRole(["super_admin"]);
}

export async function establishSession(accountId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const meta = await requestMeta();

  await db.insert(authSessions).values({
    tokenHash: hashToken(token),
    accountId,
    expiresAt,
    ip: meta.ip,
    userAgent: meta.userAgent,
  });

  await db
    .update(authAccounts)
    .set({ lastLoginAt: new Date() })
    .where(eq(authAccounts.id, accountId));

  const oldSessions = await db
    .select({ id: authSessions.id })
    .from(authSessions)
    .where(eq(authSessions.accountId, accountId))
    .orderBy(desc(authSessions.createdAt))
    .limit(100);

  const staleIds = oldSessions
    .slice(MAX_SESSIONS_PER_ACCOUNT)
    .map((session) => session.id);

  if (staleIds.length > 0) {
    await db.delete(authSessions).where(inArray(authSessions.id, staleIds));
  }

  (await cookies()).set(
    SESSION_COOKIE,
    token,
    sessionCookieOptions(expiresAt),
  );
}

export async function revokeCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (token) {
    await db
      .delete(authSessions)
      .where(eq(authSessions.tokenHash, hashToken(token)));
  }

  cookieStore.delete(SESSION_COOKIE);
}

export async function recordAuthEvent(input: {
  accountId?: string | null;
  actorName?: string | null;
  event: string;
  detail?: string | null;
}): Promise<void> {
  const meta = await requestMeta();
  await db.insert(authEvents).values({
    accountId: input.accountId ?? null,
    actorName: input.actorName ?? null,
    event: input.event,
    detail: input.detail ?? null,
    ip: meta.ip,
    userAgent: meta.userAgent,
  });
}
