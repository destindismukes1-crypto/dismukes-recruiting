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
function alertEmailCheck(value, doors, label) {
  const email = normalizeEmail(value);
  if (!email) return { ok: true, email: null };
  if (!isValidEmail(email)) {
    return { ok: false, error: `That ${label} email does not look complete. Check it and try again.` };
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

export function backupEmailCheck(value, doors = []) {
  return alertEmailCheck(value, doors, "backup");
}

/**
 * Same locks for the second alert person: a real-looking address, never a
 * watched door, and an empty box clears it. Saving an address never proves
 * the mailbox exists, and alert email delivery is still being tested.
 */
export function secondAlertEmailCheck(value, doors = []) {
  return alertEmailCheck(value, doors, "second alert person");
}

/** Paid features open only for a founder or an active paid record. */
export function hasPaidAccess(entitlement) {
  return (
    entitlement?.plan === "founder" ||
    (entitlement?.plan === "paid" && entitlement?.status === "active")
  );
}

/**
 * Plain words for a check-now reply. Success is claimed only when the
 * checker answers 200 with ok set true; anything else stays an error.
 */
export function checkNowResult(status, body = {}) {
  const data = body && typeof body === "object" ? body : {};
  if (status === 200 && data.ok === true) {
    if (!Number.isFinite(Number(data.doors_checked))) {
      return { ok: true, text: "Check finished. The doors below are refreshed." };
    }
    const checked = Math.max(0, Math.trunc(Number(data.doors_checked)));
    const failures = Array.isArray(data.failures)
      ? data.failures.length
      : Number.isFinite(Number(data.failures))
        ? Math.max(0, Math.trunc(Number(data.failures)))
        : 0;
    if (!checked && !failures) {
      return { ok: true, text: "The check ran, but there were no doors to check." };
    }
    return {
      ok: true,
      text:
        `Check finished: ${checked} ${checked === 1 ? "door" : "doors"} checked` +
        (failures ? `, ${failures} ${failures === 1 ? "failure" : "failures"} reported` : "") +
        ". The doors below are refreshed.",
    };
  }
  if (status === 403) {
    return {
      ok: false,
      text: "Check now is for paid and founder accounts, so no check ran for this account.",
    };
  }
  if (status === 429) {
    const seconds = Number(data.retry_after_seconds);
    const wait = Number.isFinite(seconds) && seconds > 0
      ? seconds < 60
        ? `about ${Math.ceil(seconds)} seconds`
        : `about ${Math.ceil(seconds / 60)} ${Math.ceil(seconds / 60) === 1 ? "minute" : "minutes"}`
      : "a little while";
    return { ok: false, text: `Too soon for another check. No check ran. Try again in ${wait}.` };
  }
  if (status === 401) {
    return { ok: false, text: "Your sign-in ran out, so no check ran. Sign in again with a new link." };
  }
  return {
    ok: false,
    text: "The check did not finish, so nothing below was refreshed from it. Try again in a little while.",
  };
}

/**
 * A phone number in international form (+1...), or null when it does not
 * look like one. Plain ten-digit numbers are read as United States numbers.
 * This never proves the number is yours or can receive texts.
 */
export function normalizePhoneE164(value) {
  const raw = String(value ?? "").trim();
  if (!raw || /[a-z]/i.test(raw)) return null;
  const plus = raw.startsWith("+");
  if (raw.slice(1).includes("+")) return null;
  const digits = raw.replace(/\D/g, "");
  if (plus) {
    return digits.length >= 8 && digits.length <= 15 && !digits.startsWith("0") ? `+${digits}` : null;
  }
  if (digits.length === 10 && !/^[01]/.test(digits)) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1") && !/^[01]/.test(digits.slice(1))) {
    return `+${digits}`;
  }
  return null;
}

/**
 * Text alerts save only with the consent box ticked. An empty box clears
 * the number and the consent together.
 */
export function alertPhoneCheck(value, consentChecked) {
  if (!String(value ?? "").trim()) return { ok: true, phone: null };
  const phone = normalizePhoneE164(value);
  if (!phone) {
    return {
      ok: false,
      error: "That phone number does not look complete. Use ten digits, or start with + and the country code.",
    };
  }
  if (!consentChecked) {
    return {
      ok: false,
      error: "Tick the consent box first. No number is saved without it.",
    };
  }
  return { ok: true, phone };
}

export function formatApproxDuration(minutes) {
  const total = Math.max(0, Math.round(Number(minutes) || 0));
  if (total < 60) return `${total}m`;
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours < 48) return rest ? `${hours}h ${rest}m` : `${hours}h`;
  const days = Math.floor(hours / 24);
  const restHours = hours % 24;
  return restHours ? `${days}d ${restHours}h` : `${days}d`;
}

/**
 * Outage clock from one door's check history, newest or any order.
 * Checks run about every 30 minutes, so every time here is about, never
 * exact: a problem can start between checks. Red is a confirmed problem.
 * Yellow after red is still can't tell, so it is never called recovered;
 * only a green latest check earns that word. `truncated` means the red run
 * reaches the oldest check we loaded, so it may have started earlier.
 */
export function outageClock(checks = [], now = new Date()) {
  const rows = (checks || [])
    .map((check) => ({ light: check?.light, at: new Date(check?.checked_at).getTime() }))
    .filter((check) => Number.isFinite(check.at))
    .sort((a, b) => b.at - a.at);
  if (!rows.length) return null;
  const nowAt = new Date(now).getTime();
  if (!Number.isFinite(nowAt)) return null;

  const firstRed = rows.findIndex((check) => check.light === "red");
  if (firstRed === -1) return null;
  let lastRed = firstRed;
  while (lastRed + 1 < rows.length && rows[lastRed + 1].light === "red") lastRed += 1;
  const since = rows[lastRed].at;
  const truncated = lastRed === rows.length - 1;

  if (firstRed === 0) {
    return {
      state: "down",
      since: new Date(since).toISOString(),
      minutes: Math.max(0, Math.round((nowAt - since) / 60000)),
      truncated,
    };
  }

  // The check right after the red run is when red was first no longer found.
  const until = rows[firstRed - 1].at;
  if (nowAt - until > 7 * 24 * 60 * 60000) return null; // not recent
  return {
    state: rows[0].light === "green" ? "recovered" : "unclear_after_problem",
    since: new Date(since).toISOString(),
    until: new Date(until).toISOString(),
    minutes: Math.max(0, Math.round((until - since) / 60000)),
    truncated,
  };
}

/**
 * Weekly proof note status. Sent is claimed only for a row marked sent
 * with a sent time on it; a row in any other state is named as it is.
 */
export function weeklyProofState(rows = []) {
  const list = (rows || []).filter((row) => row && row.week_start);
  if (!list.length) return { state: "none" };
  const byWeek = [...list].sort((a, b) => String(b.week_start).localeCompare(String(a.week_start)));
  const sent = byWeek.find((row) => row.status === "sent" && row.sent_at);
  if (sent) return { state: "sent", week_start: sent.week_start, sent_at: sent.sent_at };
  const latest = byWeek[0];
  return {
    state: "recorded",
    week_start: latest.week_start,
    status: String(latest.status || "not marked sent").replaceAll("_", " "),
  };
}

export const WATCH_HAWK_PAYMENT_LINK =
  "https://buy.stripe.com/3cI8wQ1vqfhI2X4cUCgfu00";

/**
 * Destin's existing $15 a month payment link, tied to the signed-in account.
 * The checkout may say "Dismukes Recruiting Subscription" — that is the same
 * link. This only builds the address; it does not prove payment. Paid
 * unlock is connected to Stripe, but a real customer payment has not
 * tested it yet.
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

/** Sign-in link errors, kept separate so an email rate limit is never read as a plan limit. */
export function signInError(error) {
  const raw = String(error?.message ?? error ?? "").toLowerCase();
  const code = String(error?.code ?? "").toLowerCase();
  const status = Number(error?.status ?? 0);
  const seconds = raw.match(/after (\d+) seconds?/)?.[1];
  if (seconds) return `Too soon for another sign-in link. Wait ${seconds} seconds, then tap once. No new link was sent.`;
  if (code === "over_email_send_rate_limit" || raw.includes("email rate limit")) {
    return "The sign-in email limit was hit, so no new link was sent. Wait a while before asking again — tapping more will not speed it up.";
  }
  if (code === "over_request_rate_limit" || status === 429 || raw.includes("too many requests")) {
    return "Too many sign-in tries too fast, so no new link was sent. Wait a few minutes, then tap once.";
  }
  if (raw.includes("email address not authorized") || code === "email_address_not_authorized") {
    return "Sign-in email is not open to this address yet. The email sender still needs setting up. No link was sent.";
  }
  if (raw.includes("error sending") || raw.includes("magic link email") || status >= 500) {
    return "The sign-in email service failed to send the link. This is not your email or your plan. No link was sent.";
  }
  if (raw.includes("fetch") || raw.includes("network")) {
    return "The page could not reach the sign-in service. Check your connection. No link was sent.";
  }
  return "The sign-in link did not go through, and the service did not say why. Nothing was charged.";
}

/** Turn database errors (including plan-limit triggers) into plain words. */
export function plainError(error, context = "") {
  const raw = String(error?.message ?? error ?? "").toLowerCase();
  const code = String(error?.code ?? "");

  // Door first: the database message starts "Watch Hawk plan limit:",
  // so a hawk check first would misread a door limit.
  if (raw.includes("door") && (raw.includes("limit") || raw.includes("maximum") || raw.includes("only"))) {
    return "You have reached the door limit for your plan. Free is 1 door. Remove a door first, or use the $15 link below. The paid unlock is connected to Stripe but a real customer payment has not tested it yet — if it does not turn on, call (423) 523-9361 and do not pay twice.";
  }
  if (raw.includes("hawk") && (raw.includes("limit") || raw.includes("maximum") || raw.includes("only"))) {
    return "You have reached the hawk limit for your plan. Free is 1 hawk. Remove a hawk first, or use the $15 link below. The paid unlock is connected to Stripe but a real customer payment has not tested it yet — if it does not turn on, call (423) 523-9361 and do not pay twice.";
  }
  if (raw.includes("limit") || raw.includes("plan")) {
    return "That goes past the limit for your plan. Free is 1 hawk and 1 door. The $15 link is below. The paid unlock is connected to Stripe but a real customer payment has not tested it yet — if it does not turn on, call (423) 523-9361 and do not pay twice.";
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
  if (raw.includes("sms") || raw.includes("alert_phone")) {
    return "That phone number was not saved. Check the number, tick the consent box, and try again.";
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
