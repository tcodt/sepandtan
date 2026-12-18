/**
 * Compatibility shim — used by components/account/become-coach-form-sheet.tsx
 * Real endpoint: POST /user/coach (features/role/api.requestCoachRole)
 */

import { requestCoachRole } from "@/features/role/api";
import type { UserProfile } from "@/lib/types/plan";
import { useUserStore } from "@/lib/store/user-store";

export type SubmitCoachRequestInput = {
  userId: string;
  name: string;
  specialties: string[];
  experienceYears: number;
  bio: string;
  instagram?: string | null;
  website?: string | null;
};

/**
 * Registers coach role request against real API.
 * Returns a local profile snapshot for the sheet to update Zustand.
 */
export async function submitCoachRequest(
  input: SubmitCoachRequestInput,
): Promise<{ user: UserProfile }> {
  const years = Math.max(
    0,
    Math.min(40, Math.floor(input.experienceYears || 0)),
  );
  const startYear = Math.max(1970, new Date().getFullYear() - years);

  const title = (input.name || "مربی").trim();
  const slugBase = title
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

  await requestCoachRole(input.userId, {
    title,
    slug: slugBase || "coach",
    headline:
      input.specialties.filter(Boolean).slice(0, 3).join(" · ") || title,
    bio: input.bio,
    experienceYears: `${startYear}-01-01T00:00:00.000Z`,
    instagram: input.instagram?.replace(/^@+/, "") || undefined,
    maxClients: 20,
    isAcceptingClients: true,
  });

  const current = useUserStore.getState().user;
  if (!current) {
    throw new Error("کاربر یافت نشد");
  }

  const nextUser: UserProfile = {
    ...current,
    role: "coach",
    roles: ["coach"],
    roleStatus: "pending",
  };

  return { user: nextUser };
}
