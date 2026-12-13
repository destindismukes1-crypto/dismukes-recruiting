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
      detail: "Your plan record is missing. Nothing here will charge you. Try signing out and back in.",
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
      detail: "This page does not take payment and has no checkout.",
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
    return "You have reached the door limit for your plan. Free is 1 door. Remove a door first, or wait for the paid shape — it is not open yet and nothing here charges you.";
  }
  if (raw.includes("hawk") && (raw.includes("limit") || raw.includes("maximum") || raw.includes("only"))) {
    return "You have reached the hawk limit for your plan. Free is 1 hawk. Remove a hawk first, or wait for the paid shape — it is not open yet and nothing here charges you.";
  }
  if (raw.includes("limit") || raw.includes("plan")) {
    return "That goes past the limit for your plan. Free is 1 hawk and 1 door. The paid shape is not open yet, and nothing here charges you.";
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
