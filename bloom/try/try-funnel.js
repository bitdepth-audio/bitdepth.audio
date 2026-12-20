/**
 * Quick account-creation funnel for Bloom Live WebAssembly DAW.
 * - Gate mode (on /bloom/try/): overlays the canvas until authenticated; exchanges #verify= tokens.
 * - Trigger mode (on homepage [data-try-funnel]): pops modal before entering /bloom/try/ if signed out.
 */
const STORAGE_TOKEN_KEY = "bitdepth_api_token";
const STORAGE_API_KEY = "bitdepth_api_base";

function storedToken() {
  try {
    return (
      localStorage.getItem(STORAGE_TOKEN_KEY) ||
      sessionStorage.getItem(STORAGE_TOKEN_KEY) ||
      ""
    );
  } catch {
    return "";
  }
}

function saveToken(tok) {
  try {
    if (tok) {
      localStorage.setItem(STORAGE_TOKEN_KEY, tok);
      sessionStorage.setItem(STORAGE_TOKEN_KEY, tok);
    } else {
      localStorage.removeItem(STORAGE_TOKEN_KEY);
      sessionStorage.removeItem(STORAGE_TOKEN_KEY);
    }
  } catch {}
}

async function resolveApiBase() {
  try {
    const saved = sessionStorage.getItem(STORAGE_API_KEY);
    if (saved && /^https?:\/\//.test(saved)) return saved;
  } catch {}

  if (
    location.hostname === "bitdepth.audio" ||
    location.hostname === "www.bitdepth.audio"
  ) {
    let base = "https://bitdepth-api.fly.dev";
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 900);
      const res = await fetch("https://api.bitdepth.audio/api/v1/status", {
        signal: ctrl.signal,
        credentials: "include",
      });
      clearTimeout(timer);
      if (res.ok) base = "https://api.bitdepth.audio";
    } catch {}
    try {
      sessionStorage.setItem(STORAGE_API_KEY, base);
    } catch {}
    return base;
  }
  return "https://bitdepth-api.fly.dev";
}

async function apiJson(apiBase, path, opts = {}) {
  const headers = new Headers(opts.headers || {});
  const tok = storedToken();
  if (tok && !headers.has("authorization")) {
    headers.set("authorization", `Bearer ${tok}`);
  }
  if (opts.body && typeof opts.body !== "string") {
    headers.set("content-type", "application/json");
    opts.body = JSON.stringify(opts.body);
  }
  const res = await fetch(`${apiBase}${path}`, {
    ...opts,
    headers,
    credentials: "include",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

async function consumeVerifyHash(apiBase) {
  if (!location.hash.startsWith("#verify=")) return;
  const raw = decodeURIComponent(location.hash.slice("#verify=".length)).trim();
  history.replaceState(null, "", location.pathname + location.search);
  if (!raw) return;
  try {
    const res = await apiJson(apiBase, "/api/v1/auth/verify", {
      method: "POST",
      body: { token: raw },
    });
    if (res?.token) saveToken(res.token);
  } catch (err) {
    console.warn("Verify exchange failed:", err);
  }
}

async function fetchMe(apiBase) {
  try {
    const me = await apiJson(apiBase, "/api/v1/me");
    return me?.user || null;
  } catch {
    return null;
  }
}

function injectModalStyles() {
  if (document.getElementById("bd-funnel-styles")) return;
  const style = document.createElement("style");
  style.id = "bd-funnel-styles";
  style.textContent = `
    .bd-f-backdrop {
      position: fixed;
      inset: 0;
      z-index: 90;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 18px;
      background: rgba(7, 10, 18, 0.76);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      opacity: 1;
      transition: opacity .18s ease;
    }
    .bd-f-backdrop.is-hidden {
      opacity: 0;
      pointer-events: none;
    }
    .bd-f-card {
      position: relative;
      width: 100%;
      max-width: 420px;
      background: #0e1320;
      border: 1px solid color-mix(in srgb, #37e3cf 42%, #222b3e);
      border-radius: 14px;
      padding: 24px 22px 20px;
      box-shadow: 0 28px 80px rgba(0, 0, 0, 0.75), 0 0 36px rgba(55, 227, 207, 0.12);
      color: #e3e8f2;
      font: 14.5px/1.45 "Instrument Sans", -apple-system, BlinkMacSystemFont, sans-serif;
    }
    .bd-f-close {
      position: absolute;
      top: 12px;
      right: 12px;
      width: 30px;
      height: 30px;
      border-radius: 7px;
      border: 1px solid #222b3e;
      background: #161d2d;
      color: #8a94ad;
      font-size: 17px;
      line-height: 1;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .bd-f-close:hover { color: #e3e8f2; border-color: #37e3cf; }
    .bd-f-kicker {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font: 600 10.5px/1 "JetBrains Mono", ui-monospace, monospace;
      letter-spacing: .11em;
      text-transform: uppercase;
      color: #37e3cf;
      margin-bottom: 10px;
    }
    .bd-f-kicker i {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #37e3cf;
      box-shadow: 0 0 8px #37e3cf;
    }
    .bd-f-card h2 {
      margin: 0 0 6px;
      font: 800 24px/1.1 "Archivo", sans-serif;
      font-stretch: 115%;
      letter-spacing: -.02em;
      color: #e3e8f2;
    }
    .bd-f-sub {
      margin: 0 0 16px;
      color: #8a94ad;
      font-size: 14px;
    }
    .bd-f-form {
      display: grid;
      gap: 10px;
    }
    .bd-f-field {
      display: grid;
      gap: 5px;
    }
    .bd-f-field label {
      font: 600 11px/1 "JetBrains Mono", ui-monospace, monospace;
      letter-spacing: .08em;
      text-transform: uppercase;
      color: #8a94ad;
    }
    .bd-f-field input {
      width: 100%;
      padding: 10px 12px;
      border-radius: 8px;
      border: 1px solid #2a3448;
      background: #070a12;
      color: #e3e8f2;
      font: 14.5px/1.2 "Instrument Sans", sans-serif;
    }
    .bd-f-field input:focus {
      border-color: #37e3cf;
      box-shadow: 0 0 0 2px rgba(55, 227, 207, 0.18);
    }
    .bd-f-field input:focus:not(:focus-visible) {
      outline: none;
    }
    :is(.bd-f-close, .bd-f-field input, .bd-f-submit, .bd-f-sso, .bd-f-foot a, .bd-user-chip):focus-visible {
      outline: 2px solid #ffb547;
      outline-offset: 2px;
    }
    @media (prefers-reduced-motion: reduce) {
      .bd-f-backdrop { transition: none; }
    }
    .bd-f-submit {
      margin-top: 4px;
      width: 100%;
      padding: 12px 16px;
      border-radius: 8px;
      border: 0;
      background: #37e3cf;
      color: #04110f;
      font: 700 14.5px/1 "Instrument Sans", sans-serif;
      cursor: pointer;
      box-shadow: 0 0 24px rgba(55, 227, 207, 0.28);
    }
    .bd-f-submit:hover { filter: brightness(1.07); }
    .bd-f-submit:disabled { opacity: .6; cursor: wait; }
    .bd-f-or {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 12px 0;
      color: #8a94ad;
      font: 500 11px/1 "JetBrains Mono", ui-monospace, monospace;
      text-transform: uppercase;
      letter-spacing: .08em;
    }
    .bd-f-or::before, .bd-f-or::after {
      content: "";
      flex: 1;
      height: 1px;
      background: #222b3e;
    }
    .bd-f-sso {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      padding: 10px 14px;
      border-radius: 8px;
      border: 1px solid #2a3448;
      background: #161d2d;
      color: #e3e8f2;
      text-decoration: none;
      font: 600 13.5px/1 "Instrument Sans", sans-serif;
    }
    .bd-f-sso:hover { border-color: #37e3cf; color: #37e3cf; }
    .bd-f-err {
      margin: 8px 0 0;
      padding: 8px 10px;
      border-radius: 7px;
      background: rgba(255, 77, 94, 0.12);
      border: 1px solid rgba(255, 77, 94, 0.4);
      color: #ff9aa4;
      font-size: 13px;
    }
    .bd-f-err.is-hidden { display: none; }
    .bd-f-foot {
      margin: 12px 0 0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      font-size: 12.5px;
      color: #8a94ad;
    }
    .bd-f-foot a { color: #37e3cf; text-decoration: none; }
    .bd-f-foot a:hover { text-decoration: underline; }
    .bd-user-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font: 500 11.5px/1 "JetBrains Mono", ui-monospace, monospace;
      color: #37e3cf;
      text-decoration: none;
      padding: 7px 10px;
      border-radius: 8px;
      border: 1px solid rgba(55, 227, 207, 0.35);
      background: rgba(55, 227, 207, 0.08);
    }
    .bd-user-chip:hover { border-color: #37e3cf; }
  `;
  document.head.appendChild(style);
}

function buildModal({ apiBase, tryDestinationUrl, dismissible, onUnlocked, source }) {
  injectModalStyles();
  const returnTo = encodeURIComponent(tryDestinationUrl);
  const ssoBase = `${apiBase}/auth/login?return_to=${returnTo}`;

  const triggerEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const wrap = document.createElement("div");
  wrap.className = "bd-f-backdrop";
  wrap.setAttribute("role", "dialog");
  wrap.setAttribute("aria-modal", "true");
  wrap.setAttribute("aria-labelledby", "bd-f-title");

  wrap.innerHTML = `
    <div class="bd-f-card">
      ${dismissible ? `<button type="button" class="bd-f-close" aria-label="Close">&times;</button>` : ""}
      <div class="bd-f-kicker"><i aria-hidden="true"></i> FREE BITDEPTH ACCOUNT</div>
      <h2 id="bd-f-title">Launch Bloom Live DAW</h2>
      <p class="bd-f-sub">Create a free account to play the live 8-track WebAssembly DAW &amp; plugins.</p>
      <form class="bd-f-form" novalidate>
        <div class="bd-f-field">
          <label for="bd-f-email">Email</label>
          <input id="bd-f-email" name="email" type="email" required placeholder="you@studio.com" autocomplete="email">
        </div>
        <div class="bd-f-field">
          <label for="bd-f-name">Name or Artist Handle (Optional)</label>
          <input id="bd-f-name" name="name" type="text" maxlength="80" placeholder="Producer / Studio" autocomplete="name">
        </div>
        <button type="submit" class="bd-f-submit">Create Free Account &amp; Launch →</button>
      </form>
      <div class="bd-f-err is-hidden" role="alert" aria-live="assertive" data-f-err></div>
      <div class="bd-f-or">or existing account</div>
      <a class="bd-f-sso" href="${ssoBase}" data-f-sso>Sign in with Bitdepth SSO</a>
      <div class="bd-f-foot">
        <span>Free · No credit card</span>
        <a href="/go/bloom/checkout/">Or get macOS/Win/Linux + 31 Plugins · $19 →</a>
      </div>
    </div>
  `;

  const emailInput = wrap.querySelector("#bd-f-email");
  const nameInput = wrap.querySelector("#bd-f-name");
  const errEl = wrap.querySelector("[data-f-err]");
  const form = wrap.querySelector("form");
  const submitBtn = wrap.querySelector(".bd-f-submit");
  const ssoLink = wrap.querySelector("[data-f-sso]");

  const showErr = (msg) => {
    if (!msg) {
      errEl.textContent = "";
      errEl.classList.add("is-hidden");
    } else {
      errEl.textContent = msg;
      errEl.classList.remove("is-hidden");
    }
  };

  emailInput.addEventListener("input", () => {
    const val = emailInput.value.trim();
    ssoLink.href = val ? `${ssoBase}&login_hint=${encodeURIComponent(val)}` : ssoBase;
  });

  const cleanupKeydown = () => document.removeEventListener("keydown", onModalKeydown);
  const close = () => {
    cleanupKeydown();
    wrap.classList.add("is-hidden");
    setTimeout(() => {
      wrap.remove();
      if (triggerEl && document.contains(triggerEl)) triggerEl.focus();
    }, 190);
  };

  function onModalKeydown(ev) {
    if (!document.body.contains(wrap)) {
      cleanupKeydown();
      return;
    }
    if (dismissible && ev.key === "Escape") {
      ev.preventDefault();
      close();
      return;
    }
    if (ev.key === "Tab") {
      const focusables = Array.from(
        wrap.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (ev.shiftKey && (document.activeElement === first || !wrap.contains(document.activeElement))) {
        ev.preventDefault();
        last.focus();
      } else if (!ev.shiftKey && (document.activeElement === last || !wrap.contains(document.activeElement))) {
        ev.preventDefault();
        first.focus();
      }
    }
  }
  document.addEventListener("keydown", onModalKeydown);

  if (dismissible) {
    wrap.querySelector(".bd-f-close")?.addEventListener("click", close);
    wrap.addEventListener("click", (ev) => {
      if (ev.target === wrap) close();
    });
  }

  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    showErr("");
    const email = emailInput.value.trim();
    if (!email || !email.includes("@")) {
      showErr("Enter a valid email address.");
      emailInput.focus();
      return;
    }
    submitBtn.disabled = true;
    const origLabel = submitBtn.textContent;
    submitBtn.textContent = "Unlocking Bloom DAW…";
    try {
      const res = await apiJson(apiBase, "/api/v1/auth/quick-signup", {
        method: "POST",
        body: {
          email,
          displayName: nameInput.value.trim(),
          source: source || "bloom-try",
        },
      });
      if (res?.mode === "verify_required") {
        location.href = `${ssoBase}&login_hint=${encodeURIComponent(email)}`;
        return;
      }
      if (res?.token) saveToken(res.token);
      cleanupKeydown();
      wrap.classList.add("is-hidden");
      setTimeout(() => wrap.remove(), 190);
      onUnlocked(res?.user || { email });
    } catch (err) {
      showErr(err.message || "Could not create account. Try Sign in with SSO below.");
      submitBtn.disabled = false;
      submitBtn.textContent = origLabel;
    }
  });

  document.body.appendChild(wrap);
  requestAnimationFrame(() => emailInput.focus());
  return wrap;
}

/** Gate /bloom/try/ directly until authenticated. Resolves once unlocked. */
export async function initTryPageGate() {
  const apiBase = await resolveApiBase();
  await consumeVerifyHash(apiBase);

  let unlocked = false;
  const blockSpace = (ev) => {
    if (!unlocked && ev.code === "Space" && ev.target?.tagName !== "INPUT") {
      ev.preventDefault();
      ev.stopImmediatePropagation();
    }
  };
  window.addEventListener("keydown", blockSpace, true);

  const attachUserChip = (user) => {
    unlocked = true;
    document.querySelector(".daw")?.classList.remove("is-locked");
    const cta = document.querySelector("header.top .cta");
    if (cta && user?.email && !cta.querySelector(".bd-user-chip")) {
      const a = document.createElement("a");
      a.className = "bd-user-chip";
      a.href = "../../dashboard/";
      a.title = "Open Downloads & Account Dashboard";
      a.textContent = user.email;
      cta.prepend(a);
    }
  };

  const user = await fetchMe(apiBase);
  if (user) {
    attachUserChip(user);
    return;
  }

  document.querySelector(".daw")?.classList.add("is-locked");
  await new Promise((resolve) => buildModal({
    apiBase,
    tryDestinationUrl: location.href.split("#")[0],
    dismissible: false,
    source: "bloom-try-gate",
    onUnlocked: (u) => {
      attachUserChip(u);
      document.getElementById("bloom-canvas")?.focus();
      resolve();
    },
  }));
}

let demoStartCounted = false;

/** demo-start: one page view of /bloom/try/started/ per page load, from a hidden frame that loads only the analytics beacon. */
export function countDemoStart() {
  if (demoStartCounted) return;
  demoStartCounted = true;
  const frame = document.createElement("iframe");
  frame.src = new URL("started/", import.meta.url).href;
  frame.hidden = true;
  frame.tabIndex = -1;
  frame.setAttribute("aria-hidden", "true");
  document.body.appendChild(frame);
}

/** Attach quick-account modal to [data-try-funnel] links on marketing pages. */
export async function initMarketingTryTriggers() {
  const links = document.querySelectorAll("[data-try-funnel]");
  if (!links.length) return;

  let apiBasePromise = null;
  let cachedUser = undefined;

  const ensureAuthChecked = async () => {
    if (!apiBasePromise) apiBasePromise = resolveApiBase();
    const apiBase = await apiBasePromise;
    if (cachedUser === undefined) {
      cachedUser = await fetchMe(apiBase);
    }
    return { apiBase, user: cachedUser };
  };

  // Warm check softly after idle so clicks respond instantaneously.
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(() => ensureAuthChecked());
  } else {
    setTimeout(() => ensureAuthChecked(), 600);
  }

  links.forEach((link) => {
    link.addEventListener("click", async (ev) => {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      ev.preventDefault();
      const destUrl = new URL(link.getAttribute("href") || "bloom/try/", location.href).href;
      const { apiBase, user } = await ensureAuthChecked();
      if (user) {
        location.href = destUrl;
        return;
      }
      buildModal({
        apiBase,
        tryDestinationUrl: destUrl,
        dismissible: true,
        source: "home-try-modal",
        onUnlocked: (u) => {
          cachedUser = u;
          location.href = destUrl;
        },
      });
    });
  });
}
