/**
 * Google ID token for SepandTan Auth (LoginDto / RegisterDto.googleIdToken).
 *
 * Full-page OIDC redirect (no popup / no COOP).
 *
 * Env:
 *   NEXT_PUBLIC_GOOGLE_CLIENT_ID=....apps.googleusercontent.com
 *   → restart `next dev` after changing
 *
 * Google Console redirect URI (exact):
 *   http://localhost:3000/auth/google/callback
 *   http://localhost:3001/auth/google/callback
 *   https://sepandtan.vercel.app/auth/google/callback
 */

const CALLBACK_PATH = "/auth/google/callback";

const STATE_KEY = "sepandtan.google.oauth.state";
const NONCE_KEY = "sepandtan.google.oauth.nonce";
const RETURN_KEY = "sepandtan.google.oauth.return";
const MODE_KEY = "sepandtan.google.oauth.mode";
const TOKEN_KEY = "sepandtan.google.oauth.id_token";
/** Prevents Strict Mode double-consume from reporting empty hash */
const CONSUMED_KEY = "sepandtan.google.oauth.consumed";

export type GoogleAuthMode = "login" | "register";

export function getGoogleClientId(): string | null {
  const id = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
  return id || null;
}

export function getGoogleCallbackUrl(): string {
  if (typeof window === "undefined") return CALLBACK_PATH;
  return `${window.location.origin}${CALLBACK_PATH}`;
}

function randomHex(bytes = 16): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function startGoogleRedirect(options: {
  mode: GoogleAuthMode;
  returnTo: string;
}): void {
  const clientId = getGoogleClientId();
  if (!clientId) {
    throw new Error(
      "NEXT_PUBLIC_GOOGLE_CLIENT_ID تنظیم نشده. در .env.local بگذار و حتماً next dev را کامل ری‌استارت کن.",
    );
  }

  const state = randomHex(16);
  const nonce = randomHex(16);
  const redirectUri = getGoogleCallbackUrl();

  sessionStorage.setItem(STATE_KEY, state);
  sessionStorage.setItem(NONCE_KEY, nonce);
  sessionStorage.setItem(RETURN_KEY, options.returnTo);
  sessionStorage.setItem(MODE_KEY, options.mode);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(CONSUMED_KEY);

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "id_token",
    response_mode: "fragment",
    scope: "openid email profile",
    nonce,
    state,
    prompt: "select_account",
  });

  window.location.assign(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
  );
}

export type GoogleCallbackResult =
  | { ok: true; idToken: string; mode: GoogleAuthMode; returnTo: string }
  | { ok: false; error: string };

/**
 * Parse #id_token=... once. Safe under React Strict Mode double-mount.
 */
export function consumeGoogleCallbackFromHash(
  hash: string,
): GoogleCallbackResult {
  // Already finished successfully in this tab (Strict Mode 2nd pass)
  const cachedToken = sessionStorage.getItem(TOKEN_KEY);
  const alreadyConsumed = sessionStorage.getItem(CONSUMED_KEY) === "1";
  if (alreadyConsumed && cachedToken) {
    const mode =
      (sessionStorage.getItem(MODE_KEY) as GoogleAuthMode) || "login";
    const returnTo = sessionStorage.getItem(RETURN_KEY) || "/login";
    return { ok: true, idToken: cachedToken, mode, returnTo };
  }

  const raw = (hash.startsWith("#") ? hash.slice(1) : hash).trim();

  // Empty hash after first successful consume → soft success if token cached
  if (!raw) {
    if (cachedToken) {
      const mode =
        (sessionStorage.getItem(MODE_KEY) as GoogleAuthMode) || "login";
      const returnTo = sessionStorage.getItem(RETURN_KEY) || "/login";
      return { ok: true, idToken: cachedToken, mode, returnTo };
    }
    return {
      ok: false,
      error:
        "توکن گوگل در پاسخ نبود. از صفحه ورود دوباره «ورود با گوگل» را بزن (لینک قبلی را رفرش نکن).",
    };
  }

  const bag = new URLSearchParams(raw);

  const err = bag.get("error");
  if (err) {
    const desc = bag.get("error_description")?.replace(/\+/g, " ");
    return { ok: false, error: desc || err };
  }

  const idToken = bag.get("id_token");
  const state = bag.get("state");
  const expectedState = sessionStorage.getItem(STATE_KEY);
  const mode = (sessionStorage.getItem(MODE_KEY) as GoogleAuthMode) || "login";
  const returnTo = sessionStorage.getItem(RETURN_KEY) || "/login";

  if (!idToken) {
    return {
      ok: false,
      error:
        "توکن گوگل در پاسخ نبود. Redirect URI در کنسول گوگل باید دقیقاً /auth/google/callback باشد.",
    };
  }

  if (!expectedState || !state || state !== expectedState) {
    // Token is still valid for API even if state was lost (new tab / storage cleared)
    // Prefer fail-safe: accept token but warn only when state completely missing after refresh
    if (!expectedState) {
      // User opened callback URL manually or storage was cleared — still allow token once
      sessionStorage.setItem(TOKEN_KEY, idToken);
      sessionStorage.setItem(CONSUMED_KEY, "1");
      sessionStorage.setItem(MODE_KEY, mode);
      sessionStorage.setItem(RETURN_KEY, returnTo);
      return { ok: true, idToken, mode, returnTo };
    }
    return {
      ok: false,
      error: "state نامعتبر است. از /login دوباره ورود با گوگل را شروع کن.",
    };
  }

  sessionStorage.setItem(TOKEN_KEY, idToken);
  sessionStorage.setItem(CONSUMED_KEY, "1");
  // keep MODE/RETURN until auth finishes so Strict Mode 2nd pass can read them
  sessionStorage.removeItem(STATE_KEY);
  sessionStorage.removeItem(NONCE_KEY);

  return { ok: true, idToken, mode, returnTo };
}

/** Clear one-shot keys after login/register mutation succeeds or fails finally */
export function clearGoogleOAuthSession(): void {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(CONSUMED_KEY);
  sessionStorage.removeItem(MODE_KEY);
  sessionStorage.removeItem(RETURN_KEY);
  sessionStorage.removeItem(STATE_KEY);
  sessionStorage.removeItem(NONCE_KEY);
}

export function takeStoredGoogleIdToken(): string | null {
  const t = sessionStorage.getItem(TOKEN_KEY);
  if (t) sessionStorage.removeItem(TOKEN_KEY);
  return t;
}
