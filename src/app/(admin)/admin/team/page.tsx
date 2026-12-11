import {
  BadgeCheck,
  KeyRound,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";
import {
  AdminStat,
  EmptyState,
  PageHeader,
  SectionCard,
  StatusPill,
} from "@/components/admin/admin-ui";
import { SubmitButton } from "@/components/admin/submit-buttons";
import {
  toggleAccountActiveAction,
  updateStaffRoleAction,
} from "@/app/(admin)/admin/actions";
import { getTeam } from "@/db/admin-queries";
import { adminPortalRoles, roleLabels } from "@/lib/auth/roles";
import { requireStoreRole } from "@/lib/auth/session";
import { timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Team" };

const assignableRoles = ["owner", "manager", "stock_associate", "picker"] as const;

export default async function AdminTeamPage() {
  const session = await requireStoreRole(adminPortalRoles);
  const team = await getTeam(session.storeId);
  const owners = team.filter((row) => row.staff.role === "owner").length;
  const withAccounts = team.filter((row) => row.account).length;
  const active = team.filter((row) => row.account?.isActive).length;

  return (
    <div>
      <PageHeader
        eyebrow="Team & access"
        title="Everyone accountable."
        description="Each staff member has an individual account, role and session. The pilot uses shared demo PINs; the same schema supports per-person PINs or SSO in production."
      />

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat
          label="Team members"
          value={String(team.length)}
          hint="Store-scoped"
          icon={<Users className="h-4 w-4" />}
        />
        <AdminStat
          label="Active accounts"
          value={String(active)}
          hint={`${withAccounts} linked`}
          icon={<KeyRound className="h-4 w-4" />}
          tone="emerald"
        />
        <AdminStat
          label="Owners"
          value={String(owners)}
          hint="At least one required"
          icon={<ShieldCheck className="h-4 w-4" />}
          tone="forest"
        />
        <AdminStat
          label="Your role"
          value={roleLabels[session.role]}
          hint={session.name}
          icon={<BadgeCheck className="h-4 w-4" />}
          tone="sky"
        />
      </div>

      <SectionCard
        className="mt-5"
        title="Team"
        description={
          session.role === "owner"
            ? "Owners can change roles and pause account access. Last-owner protection is enforced server-side."
            : "Only owners can change roles or pause accounts."
        }
      >
        {team.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title="No team yet."
              body="Staff records are seeded with the store. Add members from the database seed or a future onboarding flow."
              icon={<Users className="h-6 w-6" />}
            />
          </div>
        ) : (
          <ul className="divide-y divide-line/60">
            {team.map((row) => {
              const account = row.account;
              const isSelf = row.staff.id === session.staffId;
              return (
                <li
                  key={row.staff.id}
                  className="flex flex-wrap items-center gap-3 px-5 py-4"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-paper text-forest">
                    <UserRound className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs font-semibold">{row.staff.name}</p>
                      {isSelf ? <StatusPill tone="forest">You</StatusPill> : null}
                      <StatusPill
                        tone={account?.isActive ? "emerald" : "stone"}
                      >
                        {account?.isActive ? "Active" : "Paused"}
                      </StatusPill>
                    </div>
                    <p className="mt-0.5 text-[10px] text-muted">
                      {row.staff.phone} · joined{" "}
                      {new Date(row.staff.createdAt).toLocaleDateString("en-IN")}
                      {account?.lastLoginAt
                        ? ` · last sign-in ${timeAgo(account.lastLoginAt)}`
                        : " · never signed in"}
                    </p>
                  </div>

                  {session.role === "owner" && account ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <form action={updateStaffRoleAction}>
                        <input
                          type="hidden"
                          name="staffId"
                          value={row.staff.id}
                        />
                        <select
                          name="role"
                          defaultValue={row.staff.role}
                          aria-label={`Role for ${row.staff.name}`}
                          className="rounded-lg border border-line bg-cream px-2 py-1.5 text-[11px] outline-none focus:border-forest/40"
                        >
                          {assignableRoles.map((role) => (
                            <option key={role} value={role}>
                              {roleLabels[role]}
                            </option>
                          ))}
                        </select>
                        <SubmitButton
                          pendingLabel="…"
                          className="ml-1 rounded-lg border border-line bg-cream px-2.5 py-1.5 text-[10px] font-semibold text-forest hover:border-forest/30 disabled:opacity-60"
                        >
                          Save role
                        </SubmitButton>
                      </form>
                      <form action={toggleAccountActiveAction}>
                        <input
                          type="hidden"
                          name="staffId"
                          value={row.staff.id}
                        />
                        <input
                          type="hidden"
                          name="isActive"
                          value={account.isActive ? "off" : "on"}
                        />
                        <SubmitButton
                          pendingLabel="…"
                          disabled={isSelf && account.isActive}
                          className={`rounded-lg px-2.5 py-1.5 text-[10px] font-semibold disabled:opacity-40 ${
                            account.isActive
                              ? "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                              : "bg-forest text-cream hover:bg-leaf"
                          }`}
                        >
                          {account.isActive ? "Pause" : "Reactivate"}
                        </SubmitButton>
                      </form>
                    </div>
                  ) : (
                    <StatusPill tone="stone">
                      {roleLabels[row.staff.role as keyof typeof roleLabels] ??
                        row.staff.role}
                    </StatusPill>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <SectionCard title="Role permissions">
          <ul className="divide-y divide-line/60 text-[11px]">
            {[
              {
                role: "Owner",
                detail: "Full admin, team roles, store settings, billing owner.",
              },
              {
                role: "Manager",
                detail: "Orders, catalogue, inventory, audits, verification, reports.",
              },
              {
                role: "Stock associate",
                detail: "Shelf walks, stock updates, scanner product lookups.",
              },
              {
                role: "Picker",
                detail: "Order queue, picking, scanner payment and handover.",
              },
            ].map((row) => (
              <li key={row.role} className="px-5 py-3">
                <p className="font-semibold">{row.role}</p>
                <p className="mt-0.5 leading-relaxed text-muted">{row.detail}</p>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard title="Session security">
          <div className="space-y-2.5 px-5 py-4 text-[11px] leading-relaxed text-muted">
            <p>
              PINs are hashed with scrypt and a server-side pepper. Sessions use
              an HttpOnly <code className="rounded bg-paper px-1">kb_session</code>{" "}
              cookie with SHA-256 token hashes, a 12-hour default TTL and a
              five-session cap per account.
            </p>
            <p>
              Paused accounts lose access immediately on their next request, and
              store suspension invalidates all store-scoped sessions.
            </p>
            <p>
              For production, replace shared demo PINs with individual
              credentials or SSO. The RBAC tables and guards do not change.
            </p>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
