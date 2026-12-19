import type { Coach } from "@/lib/types/coach";
import type { CoachDetail, CoachListItem, MyCoachProfile } from "./types";

function experienceFromRaw(raw?: Record<string, unknown>): number {
  if (!raw) return 0;
  const y = raw.experienceYears;
  if (typeof y === "number" && Number.isFinite(y)) return Math.max(0, y);
  if (typeof y === "string" && y.trim()) {
    // ISO date → years since
    const t = Date.parse(y);
    if (!Number.isNaN(t)) {
      const years = new Date().getFullYear() - new Date(t).getFullYear();
      return Math.max(0, Math.min(60, years));
    }
    const n = Number(y);
    if (Number.isFinite(n)) return Math.max(0, n);
  }
  return 0;
}

export function toLegacyCoach(
  item: CoachListItem | CoachDetail,
  userId = "",
): Coach {
  const detail = item as CoachDetail;
  const raw =
    "raw" in detail && detail.raw && typeof detail.raw === "object"
      ? (detail.raw as Record<string, unknown>)
      : undefined;

  return {
    id: item.id,
    userId,
    name: item.title,
    bio: item.bio ?? item.headline ?? "",
    specialties:
      "specialtiesDetailed" in detail && detail.specialtiesDetailed?.length
        ? detail.specialtiesDetailed.map((s) => s.name)
        : [...item.specialties],
    experienceYears: experienceFromRaw(raw),
    rating: item.rating,
    reviewCount: item.reviewCount,
    pricePerPlan: 0,
    pricePerConsultation: 0,
    avatarUrl: item.avatarUrl ?? undefined,
    verified: (item.rating > 0 && item.reviewCount > 0) || false,
    isActive: item.isAcceptingClients,
    city: item.cityName ?? undefined,
    createdAt: new Date().toISOString(),
  };
}

export function toLegacyCoachFromMy(
  profile: MyCoachProfile,
  userId: string,
): Coach {
  const raw =
    profile.raw && typeof profile.raw === "object"
      ? (profile.raw as Record<string, unknown>)
      : undefined;

  return {
    id: profile.id,
    userId,
    name: profile.title,
    bio: profile.bio ?? profile.headline ?? "",
    specialties: [],
    experienceYears: experienceFromRaw(raw),
    rating: 0,
    reviewCount: 0,
    pricePerPlan: 0,
    pricePerConsultation: 0,
    avatarUrl: undefined,
    verified: false,
    isActive: profile.isAcceptingClients,
    createdAt: new Date().toISOString(),
  };
}
