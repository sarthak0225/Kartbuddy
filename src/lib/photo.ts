import type { PhotoVerificationStatus } from "@/db/schema";

export const photoStatusLabel: Record<PhotoVerificationStatus, string> = {
  pending_verification: "Pending review",
  verified: "Verified",
  rejected: "Rejected",
};

export const photoStatusTone: Record<PhotoVerificationStatus, string> = {
  pending_verification: "bg-amber-50 text-amber-700 ring-amber-200",
  verified: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  rejected: "bg-rose-50 text-rose-700 ring-rose-200",
};

/**
 * Shoppers only see reviewed evidence. Pending and rejected captures stay in
 * the staff and admin workspaces.
 */
export function customerPhotoUrl(walk: {
  photoUrl: string | null;
  photoStatus: PhotoVerificationStatus | null;
}): string | null {
  return walk.photoStatus === "verified" ? walk.photoUrl : null;
}
