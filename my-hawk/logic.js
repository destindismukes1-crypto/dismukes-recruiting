// Pure Watch Hawk front-end logic. No browser, no network, no Supabase here,
// so node:test can import this file directly.

export const HAWK_COLORS = [
  { name: "Gold", value: "#d4a017" },
  { name: "Green", value: "#22c55e" },
  { name: "Blue", value: "#38bdf8" },
  { name: "Red", value: "#ef4444" },
  { name: "Purple", value: "#a78bfa" },
  { name: "White", value: "#f5f5f0" },
];

export function normalizeEmail(value) {
  return String(value ?? "").trim().toLowerCase();
}

export function isValidEmail(value) {
  const email = normalizeEmail(value);
  if (!email || email.length > 254 || /\s/.test(email)) return false;
  const parts = email.split("@");
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || local.length > 64 || local.startsWith(".") || local.endsWith(".")) return false;
  if (!domain || !domain.includes(".") || domain.startsWith(".") || domain.endsWith(".")) return false;
  if (domain.includes("..") || local.includes("..")) return false;
  // Plain, practical check only. This never proves a mailbox exists.
  return /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email);
}

/**
 * Check a backup email before saving it.
 * Alert emails go to the backup, never to a watched door: if that door is
 * down, an alert sent to it would never reach the owner. An empty box
 * clears the backup (email: null). This never proves a mailbox exists.
 */
export function backupEmailCheck(value, doors = []) {
  const email = normalizeEmail(value);
  if (!email) return { ok: true, email: null };
  if (!isValidEmail(email)) {
    return { ok: false, error: "That backup email does not look complete. Check it and try again." };
  }
  if ((doors || []).some((door) => normalizeEmail(door?.email) === email)) {
    return {
      ok: false,
      error:
        "That is a watched door, so alerts cannot go there. Use a different email you can still open if the door goes down.",
    };
  }
  return { ok: true, email };
}

export const WATCH_HAWK_PAYMENT_LINK =
  "https://buy.stripe.com/3cI8wQ1vqfhI2X4cUCgfu00";

/**
 * Destin's existing $15 a month payment link, tied to the signed-in account.
 * The checkout may say "Dismukes Recruiting Subscription" — that is the same
 * link. This only builds the address; it does not prove payment, and the
 * account does not upgrade by itself until the payment webhook is live.
 */
export function checkoutUrl(user) {
  const id = String(user?.id ?? "").trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    return null;
  }
  const url = new URL(WATCH_HAWK_PAYMENT_LINK);
  url.searchParams.set("client_reference_id", id);
  const email = normalizeEmail(user?.email);
  if (isValidEmail(email)) url.searchParams.set("prefilled_email", email);
  return url.toString();
}

export function isValidHawkColor(value) {
  return HAWK_COLORS.some((c) => c.value === value);
}

/**
 * Plain words for a check light.
 * Honesty locks: green only means outside checks passed AND a real
 * confirmation is on record in the window. Yellow is can't tell.
 * Red is a confirmed problem only. No check yet is yellow, never green.
 */
export function lightWording(light) {
  switch (light) {
    case "green":
      return {
        light: "green",
        title: "Green — checks passed and confirmed",
        detail:
          "Outside checks passed, and a real confirmation for this door is on record in the window.",
      };
    case "red":
      return {
        light: "red",
        title: "Red — confirmed problem",
        detail: "A confirmed problem was found from outside and re-checked before turning red.",
      };
    case "yellow":
      return {
        light: "yellow",
        title: "Yellow — can't tell",
        detail:
          "We can't tell from outside that this mailbox is alive. Routing looking fine is not proof.",
      };
    case null:
    case undefined:
    case "":
      return {
        light: "yellow",
        title: "Yellow — not checked yet",
        detail: "No check has run for this door yet, so we can't tell anything yet.",
      };
    default:
      return {
        light: "yellow",
        title: "Yellow — can't tell",
        detail: "The last result was not clear, so we can't tell from outside.",
      };
  }
}

export function planWording(entitlement) {
  if (!entitlement) {
    return {
      title: "Plan record not found yet",
      detail: "Your plan record is missing. Try signing out and back in before paying for anything.",
    };
  }
  const plan = entitlement.plan;
  const status = entitlement.status;
  if (plan === "founder") {
    return { title: "Founder", detail: "Everything free forever." };
  }
  if (plan === "paid" && status !== "active") {
    const plain = String(status || "not active").replaceAll("_", " ");
    return {
      title: `Paid record — ${plain}`,
      detail:
        "New hawks and doors use the free limits while this record is " +
        `${plain}. Nothing you already made gets deleted.`,
    };
  }
  if (plan === "paid") {
    return {
      title: "Paid record on file",
      detail: "Up to 3 hawks and 3 doors while this record is active.",
    };
  }
  return { title: "Free", detail: "1 hawk and 1 door." };
}

/** Turn database errors (including plan-limit triggers) into plain words. */
export function plainError(error, context = "") {
  const raw = String(error?.message ?? error ?? "").toLowerCase();
  const code = String(error?.code ?? "");

  // Door first: the database message starts "Watch Hawk plan limit:",
  // so a hawk check first would misread a door limit.
  if (raw.includes("door") && (raw.includes("limit") || raw.includes("maximum") || raw.includes("only"))) {
    return "You have reached the door limit for your plan. Free is 1 door. Remove a door first. The $15 link is below, but payment does not unlock extra doors by itself yet.";
  }
  if (raw.includes("hawk") && (raw.includes("limit") || raw.includes("maximum") || raw.includes("only"))) {
    return "You have reached the hawk limit for your plan. Free is 1 hawk. Remove a hawk first. The $15 link is below, but payment does not unlock extra hawks by itself yet.";
  }
  if (raw.includes("limit") || raw.includes("plan")) {
    return "That goes past the limit for your plan. Free is 1 hawk and 1 door. The $15 link is below, but payment does not unlock extra hawks or doors by itself yet.";
  }
  if (code === "23505" || raw.includes("duplicate") || raw.includes("unique")) {
    return context === "door"
      ? "That door is already on your list."
      : "That is already on your list.";
  }
  if (code === "23503" || raw.includes("foreign key")) {
    return context === "hawk"
      ? "That hawk still has doors on it. Remove its doors first."
      : "That link is missing. Refresh the page and try again.";
  }
  if (raw.includes("row-level security") || raw.includes("row level security") || code === "42501") {
    return "That was not allowed for your account. Make sure you are signed in as the owner.";
  }
  if (raw.includes("consent")) {
    return "Tick the box that says this door is yours or you control it for your business.";
  }
  if (raw.includes("jwt") || raw.includes("session") || raw.includes("not authenticated")) {
    return "Your sign-in ran out. Sign in again with a new link.";
  }
  return "That did not go through. Nothing was charged. Try again, and if it keeps happening, write down what you tapped.";
}

function decodeJwtPayload(token) {
  const parts = String(token).split(".");
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

/** A service-role / secret key must never reach the browser. */
export function looksLikeServiceRoleKey(key) {
  const value = String(key ?? "").trim();
  if (value.startsWith("sb_secret_")) return true;
  const payload = decodeJwtPayload(value);
  return payload?.role === "service_role";
}

export function isConfigUsable(config) {
  if (!config) return false;
  const url = String(config.SUPABASE_URL ?? "").trim();
  const key = String(config.SUPABASE_ANON_KEY ?? "").trim();
  if (!url || !key || key.length < 20) return false;
  if (/your[-_]|placeholder|example|xxxx/i.test(url) || /your[-_]|placeholder|example|xxxx/i.test(key)) {
    return false;
  }
  if (looksLikeServiceRoleKey(key)) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
