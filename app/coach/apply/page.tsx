import { redirect } from "next/navigation";

/**
 * مسیر قدیمی / تکراری.
 * فرم رسمی apply: /role/coach-apply  →  POST /user/coach
 */
export default async function CoachApplyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const fromRaw = params.from;
  const from =
    typeof fromRaw === "string" && fromRaw.trim() ? fromRaw.trim() : "account";

  redirect(`/role/coach-apply?from=${encodeURIComponent(from)}`);
}
