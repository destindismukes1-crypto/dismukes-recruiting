import {
  alertPhoneCheck,
  backupEmailCheck,
  checkNowResult,
  checkoutUrl,
  HAWK_COLORS,
  escapeHtml,
  formatApproxDuration,
  hasPaidAccess,
  isConfigUsable,
  isValidEmail,
  isValidHawkColor,
  lightWording,
  normalizeEmail,
  outageClock,
  plainError,
  planWording,
  secondAlertEmailCheck,
  signInError,
  weeklyProofState,
} from "./logic.js";

const root = document.querySelector("#app");

let config = null;
let supabase = null;
let user = null;
let entitlement = null;
let profile = null;
let hawks = [];
let doors = [];
let alerts = [];
let checksByDoor = new Map();
let latestByDoor = new Map();
let weeklyProofRows = []; // null when the status could not be loaded
let notice = null; // { text, kind: "notice" | "error" }
let loginEmail = "";

function noticeHtml() {
  if (!notice) return "";
  return `<section id="page-notice" class="card ${notice.kind === "error" ? "error" : "notice"}"><p>${escapeHtml(notice.text)}</p></section>`;
}

function limitsBox() {
  return `
  <section class="card">
    <h2>The honest limits</h2>
    <p><strong>Outside checks only.</strong> Watch Hawk never asks for your mailbox password, a sign-in code, or permission to read your mail.</p>
    <p>DNS looking fine does <strong>not</strong> prove a mailbox is alive. Mail being accepted, or not bouncing, does not prove it either.</p>
    <p><strong>Green</strong> only means outside checks passed <em>and</em> a real confirmation for that door is on record in the window.</p>
    <p><strong>Yellow</strong> means can't tell. <strong>Red</strong> means a confirmed problem, re-checked first.</p>
    <p><strong>We only turn green on a real answer — silence is never called working.</strong></p>
    <p class="small">Scheduled checks are set to run about every 30 minutes, free doors included. That is not constant watching: a problem can start between checks, and outside DNS cannot see a locked mailbox or read your mail. No promise that every problem gets caught, or caught the minute it starts.</p>
  </section>`;
}

function paidShapeBox() {
  const url = user ? checkoutUrl(user) : null;
  const alreadyPaid = hasPaidAccess(entitlement);
  return `
  <section class="card">
    <h2>Free, or $15 a month</h2>
    <p><strong>Free first:</strong> 1 hawk and 1 door, name your hawk and pick his color, the scheduled outside checks about every 30 minutes, and the weekly proof note built in. No card.</p>
    <p><strong>$15 a month, if you want more:</strong> the paid record is set for up to 3 hawks and 3 doors, plus check now (once per 10 minutes), a second alert person, and an outage clock on each door. Paid doors are on the same scheduled rounds as free doors — check now is the extra look.</p>
    <p class="small">Alert emails (red, and no longer red) and the weekly proof note are built in and go to your backup email, never the watched door. First real customer delivery is still being tested, so this dashboard — the light, the check time, and the proof-note record — is the record to trust. Texts are not on yet.</p>
    <p><strong>Straight truth:</strong> the $15 checkout is real and the paid unlock is connected to Stripe, but a real customer payment has not tested it yet. If you pay and it does not turn on, call (423) 523-9361 — do not pay twice.</p>
    <p class="small">The checkout may say <strong>Dismukes Recruiting Subscription</strong>. That is Destin's same $15 a month link.</p>
    ${alreadyPaid
      ? "<p><strong>Your account already has the paid or founder record, so there is no payment button here.</strong></p>"
      : url
        ? `<p><a href="${escapeHtml(url)}"><strong>Get $15 a month</strong></a></p>`
        : "<p><strong>Sign in first</strong> so the $15 link is tied to your own Watch Hawk account.</p>"}
  </section>`;
}

function crewBox() {
  return `
  <section class="card">
    <h2>Need hands too?</h2>
    <p>Watch Hawk is by Dismukes Recruiting. If the job needs painters, blasters, welders, or other hands, request a crew and Destin gets it direct. Pay is up front, and no job or crew is promised until it is real.</p>
    <p><a href="https://dismukesrecruiting.com/need-a-crew.html"><strong>Request Crew</strong></a></p>
  </section>`;
}

function renderSetup() {
  root.innerHTML = `
    <section class="card notice">
      <h2>Setup needed</h2>
      <p>Watch Hawk is not connected to its database yet, so there is no dashboard to show. Nothing below is pretend data.</p>
      <p>Whoever sets this up: create the Supabase project, run the database setup, then build the public web config:</p>
      <pre>SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co \\
SUPABASE_ANON_KEY=YOUR-ANON-OR-PUBLISHABLE-KEY \\
node scripts/build.mjs</pre>
      <p class="small">See <code>web/config.example.js</code>. The anon / publishable key is public by design. A service-role key must never go in <code>web/</code>.</p>
      <p class="small">Also add this page's address to the Supabase sign-in redirect list, or the email link will not bring people back here.</p>
    </section>
    ${limitsBox()}`;
}

function renderLibraryError() {
  root.innerHTML = `
    <section class="card error">
      <h2>The sign-in library did not load</h2>
      <p>Check your connection and refresh. No data was shown and nothing was charged.</p>
    </section>
    ${limitsBox()}`;
}

function renderSignedOut() {
  root.innerHTML = `
    ${noticeHtml()}
    <section class="card">
      <h2>Start free — get your own Watch Hawk</h2>
      <p>Put in your email. We send you a sign-in link. No password to make up, no card, and we never ask for your mailbox password.</p>
      <p class="small">Then, in order: name your hawk, add the business email door you control, and save a different backup email for alerts. Your door starts yellow until a real check runs.</p>
      <form id="sign-in">
        <label for="login-email">Your email</label>
        <input id="login-email" type="email" autocomplete="email" required value="${escapeHtml(loginEmail)}">
        <button type="submit">Email me a sign-in link</button>
      </form>
    </section>
    ${paidShapeBox()}
    ${crewBox()}
    ${limitsBox()}`;

  document.querySelector("#sign-in").addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = normalizeEmail(document.querySelector("#login-email").value);
    loginEmail = email;
    if (!isValidEmail(email)) {
      notice = { kind: "error", text: "That email does not look complete. Check it and try again." };
      return renderSignedOut();
    }
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin + window.location.pathname },
    });
    notice = error
      ? { kind: "error", text: signInError(error) }
      : {
          kind: "notice",
          text: "Check that inbox and tap the sign-in link. If it is not there in a few minutes, check spam, then ask for a new link.",
        };
    renderSignedOut();
  });
}

function formatTime(value) {
  if (!value) return "Not checked yet";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Time not clear";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function swatches(name, selected = HAWK_COLORS[0].value) {
  return `<div class="swatches">${HAWK_COLORS.map((c) => `
    <label class="swatch">
      <input type="radio" name="${escapeHtml(name)}" value="${c.value}" ${c.value === selected ? "checked" : ""}>
      <i style="background:${c.value}"></i>${c.name}
    </label>`).join("")}</div>`;
}

function hawkHtml(hawk) {
  const color = isValidHawkColor(hawk.color) ? hawk.color : HAWK_COLORS[0].value;
  const doorCount = doors.filter((d) => d.hawk_id === hawk.id).length;
  return `
  <div class="item">
    <div class="row"><span class="hawk-chip" style="background:${color}"></span>
      <div><h3>${escapeHtml(hawk.name)}</h3>
      <p class="small">${doorCount === 1 ? "1 door" : `${doorCount} doors`} on this hawk</p></div>
    </div>
    <details>
      <summary>Rename or recolor this hawk</summary>
      <form class="edit-hawk" data-id="${escapeHtml(hawk.id)}">
        <label>Hawk name <input type="text" name="name" maxlength="60" required value="${escapeHtml(hawk.name)}"></label>
        <label>Color</label>${swatches(`color-${hawk.id}`, color)}
        <button type="submit" class="secondary">Save hawk</button>
      </form>
    </details>
    <button type="button" class="danger delete-hawk" data-id="${escapeHtml(hawk.id)}">Remove this hawk</button>
  </div>`;
}

function doorHtml(door) {
  const check = latestByDoor.get(door.id) || null;
  const wording = lightWording(check?.light);
  const hawk = hawks.find((h) => h.id === door.hawk_id);
  return `
  <div class="item">
    <div class="row"><span class="dot ${wording.light}"></span>
      <div>
        <h3>${escapeHtml(door.label || door.email)}</h3>
        ${door.label ? `<p>${escapeHtml(door.email)}</p>` : ""}
        <p><strong>${escapeHtml(wording.title)}</strong></p>
        <p class="muted">${escapeHtml(wording.detail)}</p>
        ${check?.summary ? `<p>${escapeHtml(check.summary)}</p>` : ""}
        <p class="small">Last checked: ${escapeHtml(check ? formatTime(check.checked_at) : "Not checked yet")}</p>
        ${cleanStreakHtml(door, check)}
        <p class="small">Hawk: ${escapeHtml(hawk?.name || "not found")}
          ${door.paused ? '<span class="pill">Paused</span>' : ""}
          ${door.verification_status === "verified"
            ? '<span class="pill">Verified</span>'
            : '<span class="pill">You said this door is yours</span>'}
        </p>
        ${door.verification_status === "verified" ? "" : '<p class="small">It has not been verified another way yet.</p>'}
        ${outageHtml(door)}
      </div>
    </div>
    <div class="actions">
      <button type="button" class="confirm-door" data-id="${escapeHtml(door.id)}">I got mail at this door</button>
      <button type="button" class="danger delete-door" data-id="${escapeHtml(door.id)}">Remove this door</button>
    </div>
    <p class="small">Tap “I got mail at this door” only when real mail reached you there. It records your confirmation for the next check. It does not turn the light green by itself.</p>
  </div>`;
}

// Real habit layer only: consecutive stored green checks, never invented days.
function cleanStreakHtml(door, latest) {
  if (!latest || latest.light !== "green") return "";
  const checks = checksByDoor.get(door.id) || [];
  if (!checks.length || checks[0].checked_at !== latest.checked_at) return "";
  let n = 0;
  for (const c of checks) { if (c.light !== "green") break; n += 1; }
  if (!n) return "";
  return `<p class="small"><strong>Clean checks in a row:</strong> ${n} real stored check${n === 1 ? "" : "s"}${n === checks.length ? " in the history loaded" : ""}.</p>`;
}

function alertHtml(alert) {
  const door = doors.find((d) => d.id === alert.door_id);
  return `
  <div class="item">
    <p><strong>${escapeHtml(door?.email || "A door")}</strong></p>
    <p>${escapeHtml(alert.message)}</p>
    <p class="small">${escapeHtml(formatTime(alert.created_at))}${alert.acknowledged_at ? " · Seen" : ""}</p>
    ${alert.acknowledged_at ? "" : `<button type="button" class="secondary ack-alert" data-id="${escapeHtml(alert.id)}">I saw this</button>`}
  </div>`;
}

function formatDay(value) {
  const match = String(value ?? "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(value);
  if (Number.isNaN(date.getTime())) return "a week on record";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function paidUpsell(feature) {
  return `<p class="small"><strong>${escapeHtml(feature)}</strong> is part of $15 a month. The $15 link is below. The paid unlock is connected to Stripe but has not been through a real customer payment yet — if it does not turn on after checkout, call (423) 523-9361 and do not pay twice.</p>`;
}

function outageHtml(door) {
  if (!hasPaidAccess(entitlement)) return paidUpsell("The outage clock");
  const checks = checksByDoor.get(door.id) || [];
  if (!checks.length) return '<p class="small"><strong>Outage clock:</strong> no checks loaded for this door yet.</p>';
  const clock = outageClock(checks);
  if (!clock) {
    return '<p class="small"><strong>Outage clock:</strong> no confirmed problem in the recent checks loaded.</p>';
  }
  const since = `${clock.truncated ? "at least " : ""}${formatTime(clock.since)}`;
  const about = `<p class="small">Based on checks about every 30 minutes, so this is not exact. A problem can start or end between checks.</p>`;
  if (clock.state === "down") {
    return `<p><strong>Outage clock:</strong> Down since ${escapeHtml(since)} — about ${escapeHtml(formatApproxDuration(clock.minutes))}.</p>${about}`;
  }
  const span = `red from ${escapeHtml(since)}, first no longer red at ${escapeHtml(formatTime(clock.until))} — about ${escapeHtml(formatApproxDuration(clock.minutes))}`;
  return clock.state === "recovered"
    ? `<p><strong>Outage clock:</strong> Last outage ${span}. The latest check is green.</p>${about}`
    : `<p><strong>Outage clock:</strong> Last confirmed problem ${span}. The latest check still can't tell, so that is not proof it recovered.</p>${about}`;
}

function checkNowHtml() {
  if (!hasPaidAccess(entitlement)) {
    return '<p class="small">Your free door is in the scheduled checks about every 30 minutes.</p>' + paidUpsell("Check now");
  }
  if (!doors.length) return '<p class="small"><strong>Check now:</strong> add a door first, then this can check it.</p>';
  return `
    <button type="button" id="check-now">Check now</button>
    <p class="small">Runs the outside checks on your doors right away, instead of waiting for the next round about every 30 minutes. It may ask you to wait between checks.</p>`;
}

function weeklyProofHtml() {
  if (weeklyProofRows === null) {
    return '<p class="small"><strong>Weekly proof note:</strong> the status could not be loaded, so nothing is claimed here.</p>';
  }
  const proof = weeklyProofState(weeklyProofRows);
  if (proof.state === "sent") {
    return `<p class="small"><strong>Weekly proof note:</strong> last sent for the week of ${escapeHtml(formatDay(proof.week_start))}, sent ${escapeHtml(formatTime(proof.sent_at))}.</p>`;
  }
  if (proof.state === "recorded") {
    return `<p class="small"><strong>Weekly proof note:</strong> the week of ${escapeHtml(formatDay(proof.week_start))} is on record as ${escapeHtml(proof.status)}. It is not marked sent.</p>`;
  }
  return '<p class="small"><strong>Weekly proof note:</strong> none on record yet. The weekly proof note is built in for an account with a door and a backup email; first real customer delivery is still being tested, and a note is only called sent when the record here says sent.</p>';
}

function secondAlertHtml() {
  const saved = profile?.second_alert_email || "";
  return `
    <section class="card">
      <h2>Second alert person</h2>
      <p>One more person who gets the alert if a door goes red, so it does not rest on one inbox.</p>
      <p class="small">Never a watched door itself. ${saved ? `Saved now: ${escapeHtml(saved)}` : "Nobody saved yet."} Alert email is built in, but first real customer delivery is still being tested, so saving a person here is not proof an email was sent.</p>
      ${hasPaidAccess(entitlement) ? `
      <form id="second-alert-email">
        <label for="second-alert-input">Second alert person email</label>
        <input id="second-alert-input" type="email" autocomplete="email" value="${escapeHtml(saved)}" placeholder="them@anotheremail.com">
        <button type="submit">Save second alert person</button>
      </form>
      <p class="small">Leave the box empty and save to clear it.</p>` : `
      ${paidUpsell("A second alert person")}
      ${saved ? '<button type="button" id="clear-second-alert" class="secondary">Clear the saved second alert person</button>' : ""}`}
    </section>`;
}

function textAlertsHtml() {
  const saved = profile?.alert_phone || "";
  return `
    <section class="card">
      <h2>Text alerts</h2>
      <p><strong>Straight truth: texts are not on yet.</strong> Texts are not on until the texting service is connected. Saving a number here does not turn texts on, and no text is sent from this page.</p>
      <p class="small">A trial texting service can only text verified numbers. Customer texts need a paid upgrade of that service plus carrier A2P registration first.</p>
      <p class="small">${saved
        ? `Saved now: ${escapeHtml(saved)}${profile?.sms_consent_at ? `, consent given ${escapeHtml(formatTime(profile.sms_consent_at))}` : ""}.`
        : "No phone number saved yet."}</p>
      <form id="text-alerts">
        <label for="alert-phone-input">Phone number for alert texts</label>
        <input id="alert-phone-input" type="tel" autocomplete="tel" value="${escapeHtml(saved)}" placeholder="423-555-0100">
        <label class="check">
          <input id="sms-consent" type="checkbox">
          <span>I agree Watch Hawk can text this number alert texts about my doors when texting is connected. Message and data rates may apply. You can turn this off here anytime.</span>
        </label>
        <button type="submit">Save phone number</button>
      </form>
      <p class="small">The consent box must be ticked each time a number is saved or changed. Leave the number empty and save, or use the turn-off button, to clear the number and the consent together.</p>
      ${saved ? '<button type="button" id="clear-text-alerts" class="secondary">Turn text alerts off and clear my number</button>' : ""}
    </section>`;
}

function renderDashboard() {
  const plan = planWording(entitlement);
  root.innerHTML = `
    ${noticeHtml()}
    <section class="card">
      <h2>Your Watch Hawk</h2>
      <p class="small">Signed in as ${escapeHtml(user.email || "your account")}</p>
      <p><strong>Plan: ${escapeHtml(plan.title)}</strong><br><span class="muted">${escapeHtml(plan.detail)}</span></p>
      ${hawks.length && !doors.length
        ? '<p><strong>One step left:</strong> your hawk has no door yet. <a href="#your-doors"><strong>Add your door</strong></a></p>'
        : ""}
      <button type="button" id="sign-out" class="secondary">Sign out</button>
    </section>

    <section class="card">
      <h2>Backup email for alerts</h2>
      <p>Alert emails and the weekly proof note are built to go to this backup email — <strong>never to the watched door itself</strong>. If a door goes down, an alert sent to that door would never reach you. First real customer delivery is still being tested.</p>
      <p class="small">Use a different email you can still open. ${profile?.backup_email ? `Saved now: ${escapeHtml(profile.backup_email)}` : "No backup email saved yet, so no alert email can be sent."}</p>
      <form id="backup-email">
        <label for="backup-email-input">Backup email</label>
        <input id="backup-email-input" type="email" autocomplete="email" value="${escapeHtml(profile?.backup_email || "")}" placeholder="you@anotheremail.com">
        <button type="submit">Save backup email</button>
      </form>
      <p class="small">Leave the box empty and save to clear it.</p>
      ${weeklyProofHtml()}
    </section>

    ${secondAlertHtml()}
    ${textAlertsHtml()}

    <section class="card">
      <h2>Your hawks</h2>
      ${hawks.length ? hawks.map(hawkHtml).join("") : "<p>No hawk yet. Name your first one below.</p>"}
      <form id="new-hawk">
        <label for="hawk-name">Name your hawk</label>
        <input id="hawk-name" type="text" maxlength="60" required placeholder="Example: Goldie">
        <label>Pick a color</label>
        ${swatches("new-hawk-color")}
        <button type="submit">Make my hawk</button>
      </form>
    </section>

    <section class="card" id="your-doors">
      <h2>Your doors</h2>
      <p class="small">A door is a business email address you need working.</p>
      ${checkNowHtml()}
      ${doors.length ? doors.map(doorHtml).join("") : "<p>No door yet.</p>"}
      ${hawks.length ? `
      <form id="new-door" novalidate>
        <label for="door-hawk">Which hawk watches it?</label>
        <select id="door-hawk" required>
          ${hawks.map((h) => `<option value="${escapeHtml(h.id)}">${escapeHtml(h.name)}</option>`).join("")}
        </select>
        <label for="door-email">Business email door</label>
        <input id="door-email" type="email" required placeholder="you@yourbusiness.com">
        <label for="door-label">Name for this door (optional)</label>
        <input id="door-label" type="text" maxlength="80" placeholder="Example: Jobs inbox">
        <label class="check">
          <input id="door-consent" type="checkbox" required>
          <span>This door is mine or I control it for my business</span>
        </label>
        <p id="door-error" class="card error" role="alert" hidden></p>
        <button type="submit" id="add-door">Add this door</button>
      </form>` : "<p>Make a hawk first, then add a door.</p>"}
    </section>

    <section class="card">
      <h2>Alerts</h2>
      ${alerts.length ? alerts.map(alertHtml).join("") : "<p>No alerts on record.</p>"}
    </section>

    ${paidShapeBox()}
    ${crewBox()}
    ${limitsBox()}`;

  bindDashboard();
}

async function refresh(message = null) {
  notice = message;
  await loadData();
  renderDashboard();
}

function bindDashboard() {
  document.querySelector("#sign-out").addEventListener("click", async () => {
    await supabase.auth.signOut();
    user = null;
    notice = { kind: "notice", text: "Signed out." };
    renderSignedOut();
  });

  document.querySelector("#backup-email").addEventListener("submit", async (event) => {
    event.preventDefault();
    const check = backupEmailCheck(document.querySelector("#backup-email-input").value, doors);
    if (!check.ok) return refresh({ kind: "error", text: check.error });
    const { error } = await supabase.from("profiles")
      .upsert({ id: user.id, backup_email: check.email }, { onConflict: "id" });
    await refresh(error
      ? { kind: "error", text: plainError(error) }
      : {
          kind: "notice",
          text: check.email
            ? "Backup email saved. Alerts are built to go there, never to the watched door. Delivery is still being tested."
            : "Backup email cleared. No alert email can be sent until you save one.",
        });
  });

  async function saveSecondAlert(email) {
    const { error } = await supabase.from("profiles")
      .upsert({ id: user.id, second_alert_email: email }, { onConflict: "id" });
    await refresh(error
      ? { kind: "error", text: plainError(error) }
      : {
          kind: "notice",
          text: email
            ? "Second alert person saved. Alert email delivery is still being tested, so this is not proof an email was sent."
            : "Second alert person cleared.",
        });
  }

  document.querySelector("#second-alert-email")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const check = secondAlertEmailCheck(document.querySelector("#second-alert-input").value, doors);
    if (!check.ok) return refresh({ kind: "error", text: check.error });
    await saveSecondAlert(check.email);
  });

  document.querySelector("#clear-second-alert")?.addEventListener("click", () => saveSecondAlert(null));

  async function saveTextAlerts(phone) {
    const { error } = await supabase.from("profiles")
      .upsert(
        { id: user.id, alert_phone: phone, sms_consent_at: phone ? new Date().toISOString() : null },
        { onConflict: "id" },
      );
    await refresh(error
      ? { kind: "error", text: plainError(error) }
      : {
          kind: "notice",
          text: phone
            ? "Phone number and consent saved. Texts are still not on until the texting service is connected."
            : "Text alerts turned off. The number and the consent are both cleared.",
        });
  }

  document.querySelector("#text-alerts").addEventListener("submit", async (event) => {
    event.preventDefault();
    const check = alertPhoneCheck(
      document.querySelector("#alert-phone-input").value,
      document.querySelector("#sms-consent").checked,
    );
    if (!check.ok) return refresh({ kind: "error", text: check.error });
    await saveTextAlerts(check.phone);
  });

  document.querySelector("#clear-text-alerts")?.addEventListener("click", () => saveTextAlerts(null));

  document.querySelector("#check-now")?.addEventListener("click", async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    button.textContent = "Checking…";
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) {
      return refresh({ kind: "error", text: checkNowResult(401).text });
    }
    let result;
    try {
      const response = await fetch(
        `${String(config.SUPABASE_URL).replace(/\/+$/, "")}/functions/v1/watch-hawk-checker`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            apikey: config.SUPABASE_ANON_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ action: "check_now" }),
        },
      );
      result = checkNowResult(response.status, await response.json().catch(() => ({})));
    } catch {
      result = { ok: false, text: "Check now could not be reached, so no check is claimed. Check your connection and try again." };
    }
    // Success and failure both reload the doors straight from the database,
    // so the page never shows a result the checker did not write.
    await refresh({ kind: result.ok ? "notice" : "error", text: result.text });
  });

  document.querySelector("#new-hawk").addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = document.querySelector("#hawk-name").value.trim();
    const color = document.querySelector('input[name="new-hawk-color"]:checked')?.value;
    if (!name || !isValidHawkColor(color)) {
      return refresh({ kind: "error", text: "Give your hawk a name and pick a color." });
    }
    const { error } = await supabase.from("hawks").insert({ owner_id: user.id, name, color });
    await refresh(error
      ? { kind: "error", text: plainError(error, "hawk") }
      : { kind: "notice", text: `${name} is yours.` });
  });

  document.querySelectorAll(".edit-hawk").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const id = form.dataset.id;
      const name = form.elements.name.value.trim();
      const color = form.querySelector('input[type="radio"]:checked')?.value;
      if (!name || !isValidHawkColor(color)) {
        return refresh({ kind: "error", text: "Give your hawk a name and pick a color." });
      }
      const { error } = await supabase.from("hawks").update({ name, color }).eq("id", id);
      await refresh(error
        ? { kind: "error", text: plainError(error, "hawk") }
        : { kind: "notice", text: "Hawk saved." });
    });
  });

  document.querySelector("#new-door")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    // Errors stay right here at the door form. A full refresh used to put
    // them at the top of a long page and wipe what was typed, so on a phone
    // a failed add could look like nothing happened at all.
    const errorBox = document.querySelector("#door-error");
    const showDoorError = (text) => {
      errorBox.textContent = text;
      errorBox.hidden = false;
      errorBox.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    const email = normalizeEmail(document.querySelector("#door-email").value);
    const label = document.querySelector("#door-label").value.trim() || null;
    const hawk_id = document.querySelector("#door-hawk").value;
    if (!hawk_id) {
      return showDoorError("Pick which hawk watches this door first.");
    }
    if (!isValidEmail(email)) {
      return showDoorError("That email does not look complete. Check it and tap Add this door again.");
    }
    if ([profile?.backup_email, profile?.second_alert_email]
        .some((saved) => saved && normalizeEmail(saved) === email)) {
      return showDoorError("That address is saved for your alerts, and alerts can never go to the watched door itself. Save a different backup email above first, then add this door.");
    }
    if (!document.querySelector("#door-consent").checked) {
      return showDoorError("Tick the box that says this door is yours or you control it for your business, then tap Add this door again.");
    }
    const button = document.querySelector("#add-door");
    button.disabled = true;
    button.textContent = "Adding…";
    const { error } = await supabase.from("doors").insert({
      owner_id: user.id,
      hawk_id,
      email,
      label,
      consent_attested_at: new Date().toISOString(),
    });
    if (error) {
      button.disabled = false;
      button.textContent = "Add this door";
      return showDoorError(`Door not added. ${plainError(error, "door")}`);
    }
    await refresh({ kind: "notice", text: "Door added. It stays yellow until a check runs — yellow means can't tell yet." });
    document.querySelector("#page-notice")?.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  document.querySelectorAll(".confirm-door").forEach((button) => {
    button.addEventListener("click", async () => {
      const { error } = await supabase.from("confirmations").insert({
        owner_id: user.id,
        door_id: button.dataset.id,
        kind: "owner",
      });
      await refresh(error
        ? { kind: "error", text: plainError(error) }
        : { kind: "notice", text: "Confirmation recorded. The next check can use it. This alone does not turn the light green." });
    });
  });

  document.querySelectorAll(".ack-alert").forEach((button) => {
    button.addEventListener("click", async () => {
      const { error } = await supabase.rpc("acknowledge_alert", { alert_id: button.dataset.id });
      await refresh(error
        ? { kind: "error", text: plainError(error) }
        : { kind: "notice", text: "Marked as seen." });
    });
  });

  document.querySelectorAll(".delete-door").forEach((button) => {
    button.addEventListener("click", async () => {
      const door = doors.find((d) => d.id === button.dataset.id);
      if (!window.confirm(`Remove ${door?.email || "this door"}? Its check history may go with it.`)) return;
      const { error } = await supabase.from("doors").delete().eq("id", button.dataset.id);
      await refresh(error
        ? { kind: "error", text: plainError(error, "door") }
        : { kind: "notice", text: "Door removed." });
    });
  });

  document.querySelectorAll(".delete-hawk").forEach((button) => {
    button.addEventListener("click", async () => {
      const hawk = hawks.find((h) => h.id === button.dataset.id);
      if (doors.some((d) => d.hawk_id === button.dataset.id)) {
        return refresh({ kind: "error", text: "That hawk still has doors on it. Remove its doors first." });
      }
      if (!window.confirm(`Remove ${hawk?.name || "this hawk"}?`)) return;
      const { error } = await supabase.from("hawks").delete().eq("id", button.dataset.id);
      await refresh(error
        ? { kind: "error", text: plainError(error, "hawk") }
        : { kind: "notice", text: "Hawk removed." });
    });
  });
}

async function loadData() {
  const [planResult, profileResult, hawkResult, doorResult, alertResult, checkResult, weeklyResult, latestResult] =
    await Promise.all([
      supabase.from("entitlements")
        .select("plan,status,current_period_end")
        .eq("user_id", user.id).maybeSingle(),
      supabase.from("profiles")
        .select("backup_email,second_alert_email,alert_phone,sms_consent_at")
        .eq("id", user.id).maybeSingle(),
      supabase.from("hawks").select("id,name,color,created_at").order("created_at", { ascending: true }),
      supabase.from("doors")
        .select("id,hawk_id,email,label,verification_status,paused,created_at")
        .order("created_at", { ascending: true }),
      supabase.from("alerts")
        .select("id,door_id,kind,message,created_at,acknowledged_at")
        .order("created_at", { ascending: false }).limit(50),
      // Recent check history for this account (row security scopes it to the
      // owner): latest light per door plus the outage clock, no view assumed.
      supabase.from("checks")
        .select("id,door_id,checked_at,light,summary")
        .order("checked_at", { ascending: false }).limit(200),
      supabase.from("weekly_proof_notes")
        .select("week_start,status,sent_at")
        .order("week_start", { ascending: false }).limit(12),
      // True latest check per door: the 200-row history alone can drop a
      // paused or quiet door and falsely call it not checked yet.
      supabase.from("door_latest_check")
        .select("door_id,checked_at,light,summary"),
    ]);

  const firstError = [planResult, profileResult, hawkResult, doorResult, alertResult, checkResult]
    .find((r) => r.error)?.error;
  if (firstError && !notice) notice = { kind: "error", text: plainError(firstError) };

  entitlement = planResult.data || null;
  profile = profileResult.data || null;
  hawks = hawkResult.data || [];
  doors = doorResult.data || [];
  alerts = alertResult.data || [];
  weeklyProofRows = weeklyResult.error ? null : weeklyResult.data || [];

  checksByDoor = new Map();
  latestByDoor = new Map();
  for (const check of checkResult.data || []) {
    if (!checksByDoor.has(check.door_id)) checksByDoor.set(check.door_id, []);
    checksByDoor.get(check.door_id).push(check);
    if (!latestByDoor.has(check.door_id)) latestByDoor.set(check.door_id, check);
  }
  if (!latestResult.error) {
    for (const check of latestResult.data || []) latestByDoor.set(check.door_id, check);
  }
}

async function showForSession(session) {
  user = session?.user || null;
  if (!user) return renderSignedOut();
  await loadData();
  renderDashboard();
}

try {
  config = await import("./config.js");
} catch {
  config = null; // Missing config is a setup screen, never pretend data.
}

if (!isConfigUsable(config)) {
  renderSetup();
} else if (!window.supabase?.createClient) {
  renderLibraryError();
} else {
  supabase = window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY);
  const { data } = await supabase.auth.getSession();
  await showForSession(data.session);
  let shownUserId = data.session?.user?.id || null;
  supabase.auth.onAuthStateChange(async (_event, session) => {
    const nextId = session?.user?.id || null;
    if (nextId === shownUserId) return;
    shownUserId = nextId;
    await showForSession(session);
  });
}
