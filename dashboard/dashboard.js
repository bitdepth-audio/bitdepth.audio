/** Bitdepth Audio Account & Org Dashboard UI (no build step). */

const STORAGE_TOKEN_KEY = 'bitdepth_api_token';
const STORAGE_API_KEY = 'bitdepth_api_base';

const state = {
  apiBase: '',
  status: null,
  me: null,
  downloads: [],
  overview: null,
  users: [],
  userSearch: '',
  userRoleFilter: '',
  editingUserId: null,
  lookupQuery: '',
  lookupResult: null,
  providersData: null,
  providerFilter: 'all',
  providerSearch: '',
  activeTab: 'downloads',
  banner: null,
};

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtBytes(bytes) {
  if (!bytes || bytes <= 0) return 'dev metadata';
  const units = ['B', 'KB', 'MB', 'GB'];
  let n = Number(bytes);
  let idx = 0;
  while (n >= 1024 && idx < units.length - 1) {
    n /= 1024;
    idx += 1;
  }
  return `${n.toFixed(idx >= 2 ? 1 : 0)} ${units[idx]}`;
}

function fmtTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
}

function setBanner(kind, text) {
  state.banner = text ? { kind, text } : null;
  const el = document.getElementById('global-banner');
  if (!el) return;
  if (!state.banner) {
    el.className = 'banner hidden';
    el.setAttribute('role', 'status');
    el.textContent = '';
    return;
  }
  el.setAttribute('role', kind === 'err' ? 'alert' : 'status');
  el.className = `banner ${kind}`;
  el.textContent = text;
}

function clearPrivateState() {
  saveToken('');
  state.me = null;
  state.downloads = [];
  state.overview = null;
  state.users = [];
  state.userSearch = '';
  state.userRoleFilter = '';
  state.editingUserId = null;
  state.lookupQuery = '';
  state.lookupResult = null;
  state.providersData = null;
  state.providerFilter = 'all';
  state.providerSearch = '';
  state.activeTab = 'downloads';
}

function storedToken() {
  try {
    return localStorage.getItem(STORAGE_TOKEN_KEY) || sessionStorage.getItem(STORAGE_TOKEN_KEY) || '';
  } catch {
    return '';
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
  } catch {
    // ignore storage errors
  }
}

function validOriginInput(raw) {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
    const host = location.hostname;
    const isProdSite = host === 'bitdepth.audio' || host.endsWith('.bitdepth.audio') || host.endsWith('.fly.dev');
    if (isProdSite) {
      const trusted = new Set([
        location.origin,
        'https://api.bitdepth.audio',
        'https://bitdepth-api.fly.dev',
      ]);
      return trusted.has(u.origin) ? u.origin : '';
    }
    return u.origin;
  } catch {
    return '';
  }
}

async function resolveApiBase() {
  const params = new URLSearchParams(location.search);
  const queryApi = params.get('api');
  if (queryApi) {
    const cleaned = validOriginInput(queryApi);
    if (cleaned) {
      try {
        sessionStorage.setItem(STORAGE_API_KEY, cleaned);
      } catch {}
      return cleaned;
    }
  }
  try {
    const saved = sessionStorage.getItem(STORAGE_API_KEY);
    if (saved) {
      const cleaned = validOriginInput(saved);
      if (cleaned) return cleaned;
    }
  } catch {}

  if (location.hostname === 'bitdepth.audio' || location.hostname === 'www.bitdepth.audio') {
    const candidate = 'https://api.bitdepth.audio';
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 1500);
      const res = await fetch(`${candidate}/api/v1/status`, {
        signal: ctrl.signal,
        credentials: 'include',
      });
      clearTimeout(timer);
      if (res.ok) return candidate;
    } catch {
      // api.bitdepth.audio CNAME pending — fall back to Fly endpoint
    }
    return 'https://bitdepth-api.fly.dev';
  }

  return '';
}

async function apiFetch(path, opts = {}) {
  const headers = new Headers(opts.headers || {});
  const tok = storedToken();
  if (tok && !headers.has('authorization')) {
    headers.set('authorization', `Bearer ${tok}`);
  }
  if (opts.body && typeof opts.body !== 'string') {
    headers.set('content-type', 'application/json');
    opts.body = JSON.stringify(opts.body);
  }
  const url = `${state.apiBase}${path}`;
  const res = await fetch(url, {
    ...opts,
    headers,
    credentials: 'include',
  });
  let data = null;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    data = await res.json().catch(() => null);
  }
  if (!res.ok) {
    if (res.status === 401 && state.me && !path.startsWith('/api/v1/auth/')) {
      clearPrivateState();
      updateTopNav();
      setBanner('warn', 'Your session expired. Please sign in again.');
      renderSignIn();
    }
    const msg = data?.error || `Request failed (${res.status})`;
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return data;
}

function roleBadge(role) {
  const cls = role === 'owner' || role === 'admin' ? 'teal' : role === 'staff' || role === 'artist' ? 'amber' : '';
  return `<span class="badge ${cls}">${esc(role)}</span>`;
}

function statusBadge(status) {
  return `<span class="badge ${status === 'active' ? 'teal' : 'danger'}">${esc(status)}</span>`;
}

function updateTopNav() {
  const navUser = document.getElementById('nav-user');
  const logoutBtn = document.getElementById('btn-logout');
  if (state.me?.user) {
    navUser.innerHTML = `${esc(state.me.user.email)} ${roleBadge(state.me.user.role)}`;
    navUser.classList.remove('hidden');
    logoutBtn.classList.remove('hidden');
  } else {
    navUser.textContent = '';
    navUser.classList.add('hidden');
    logoutBtn.classList.add('hidden');
  }
}

function renderSignIn() {
  const status = state.status;
  const online = Boolean(status?.ok);
  const oidcEnabled = Boolean(status?.oidcEnabled);
  const devEnabled = Boolean(status?.devAuthEnabled);
  const emailConfigured = Boolean(status?.emailConfigured);

  const returnTo = encodeURIComponent(location.href.split('#')[0]);
  const ssoUrl = `${state.apiBase}/auth/login?return_to=${returnTo}`;

  const apiHostLabel = state.apiBase || location.origin;

  document.getElementById('app').innerHTML = `
    <div class="card signin-box">
      <p class="dash-kicker">BITDEPTH ACCOUNTS</p>
      <h1 style="margin:0 0 12px;font:700 22px/1.2 var(--display)">Sign in to Dashboard</h1>
      <p class="muted">Customer downloads, licenses, and internal Bitdepth Audio org management.</p>

      ${!online ? `
        <div class="banner warn" style="margin-top:14px">
          Cannot reach backend at <strong>${esc(apiHostLabel)}</strong>. Run <code>ctrl dev</code> / <code>just dev</code> locally or connect an API URL below.
        </div>
      ` : ''}

      <div class="signin-methods">
        ${oidcEnabled ? `
          <a class="btn" href="${esc(ssoUrl)}">Sign in with Bitdepth SSO</a>
        ` : ''}

        ${devEnabled ? `
          <button id="btn-dev-login" class="btn" type="button">Dev Owner Sign-In (Loopback)</button>
        ` : ''}

        ${(oidcEnabled || devEnabled) ? `<div class="divider">or email link</div>` : ''}

        <form id="form-request-link" class="field">
          <label for="signin-email">Email Address</label>
          <input id="signin-email" type="email" required placeholder="you@domain.com" autocomplete="email" ${!online || (!emailConfigured && !oidcEnabled) ? 'disabled' : ''}>
          <button
            class="${oidcEnabled || devEnabled ? 'ghost' : 'btn'}"
            type="submit"
            style="margin-top:6px"
            ${!online || (!emailConfigured && !oidcEnabled) ? 'disabled' : ''}
          >${oidcEnabled && !emailConfigured ? 'Continue with Email (SSO)' : (!emailConfigured ? 'Email delivery awaiting RESEND_API_KEY' : 'Send 15-min sign-in link')}</button>
        </form>

        ${online && !emailConfigured && !oidcEnabled ? `
          <p class="muted" style="margin:0;font-size:13px">
            Set <code>RESEND_API_KEY</code> (or <code>OIDC_*</code>) on <code>bitdepth-api</code> to enable self-serve email sign-in. Until then, mint a 15-min owner link via <code>issue_login_link</code>.
          </p>
        ` : ''}

        <p class="muted" style="margin:6px 0 0;font-size:13px">
          Need a license? <a href="https://shop.bitdepth.audio/">Visit the Bitdepth Shop →</a>
        </p>

        <details style="margin-top:6px">
          <summary class="muted" style="cursor:pointer">Backend connection settings</summary>
          <form id="form-api-base" class="form-grid" style="margin-top:10px">
            <div class="field">
              <label for="input-api-base">API Origin</label>
              <input id="input-api-base" type="url" placeholder="https://api.bitdepth.audio" value="${esc(state.apiBase || location.origin)}">
            </div>
            <button class="ghost sm" type="submit">Connect</button>
          </form>
        </details>
      </div>
    </div>
  `;

  document.getElementById('form-request-link')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const email = document.getElementById('signin-email').value.trim();
    if (!email) return;
    if (oidcEnabled && !emailConfigured) {
      location.href = `${ssoUrl}&login_hint=${encodeURIComponent(email)}`;
      return;
    }
    const btn = ev.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const res = await apiFetch('/api/v1/auth/request-link', {
        method: 'POST',
        body: { email },
      });
      if (res.emailConfigured && res.emailSent !== false) {
        setBanner('info', `If ${email} is active, a 15-minute sign-in link was sent to your inbox.`);
      } else {
        setBanner('warn', 'Transactional email is not configured on this server yet (set RESEND_API_KEY).');
      }
    } catch (err) {
      setBanner('err', err.message);
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('btn-dev-login')?.addEventListener('click', async () => {
    try {
      await apiFetch('/auth/dev-login', { method: 'POST', body: {} });
      setBanner('info', 'Signed in via local development auth.');
      await bootstrapAuthenticated();
    } catch (err) {
      setBanner('err', err.message);
    }
  });

  document.getElementById('form-api-base')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const raw = document.getElementById('input-api-base').value.trim();
    const cleaned = validOriginInput(raw);
    if (!cleaned) {
      setBanner('err', 'Enter a valid http:// or https:// origin.');
      return;
    }
    try {
      sessionStorage.setItem(STORAGE_API_KEY, cleaned);
    } catch {}
    state.apiBase = cleaned;
    setBanner(null, '');
    await init();
  });
}

function renderDownloadsTab() {
  const shopifyNote = state.me?.capabilities && !state.status?.shopifyConfigured
    ? `<span class="muted">Shopify live sync not configured in this env</span>`
    : `<button id="btn-sync-orders" class="ghost sm" type="button">Sync Shopify Orders</button>`;

  const cards = state.downloads.length
    ? `<div class="dl-grid">${state.downloads.map((d) => `
        <article class="dl-card">
          <div>
            <div class="dl-meta">
              <span class="badge teal">${esc(d.release || d.key)}</span>
              <span class="badge">${esc(fmtBytes(d.size))}</span>
              <span class="badge amber">${esc(d.source)}</span>
            </div>
            <h3>${esc(d.name)}</h3>
            <p>${esc(d.instructions)}</p>
          </div>
          <div>
            ${d.available
              ? `<a class="btn sm" href="${esc(d.url)}">Download ${esc(d.fileName)}</a>`
              : `<button class="ghost sm" type="button" disabled title="Attach CATALOG_PATH with asset binaries to download directly">Binary not attached in dev (${esc(d.fileName)})</button>`
            }
          </div>
        </article>
      `).join('')}</div>`
    : `<div class="card">
        <h3>No entitled downloads yet</h3>
        <p class="muted">Purchases made with <strong>${esc(state.me.user.email)}</strong> sync automatically when Shopify is connected, or an org admin can grant access.</p>
        <div class="row-actions" style="margin-top:12px">
          <a class="btn sm" href="https://shop.bitdepth.audio/products/complete-studio">Complete Studio · $39</a>
          <a class="ghost sm" href="https://shop.bitdepth.audio/products/bloom">Bloom + 31 Plugins · $19</a>
          <a class="ghost sm" href="https://shop.bitdepth.audio/collections/bundles">Studio Bundles · $29</a>
          <a class="ghost sm" href="https://shop.bitdepth.audio/products/halflife">Halflife · $9.99</a>
        </div>
      </div>`;

  return `
    <div class="toolbar">
      <div class="toolbar-left">
        <h2 style="margin:0">My Downloads &amp; Licenses</h2>
      </div>
      <div class="row-actions">
        <a class="ghost sm" href="https://shop.bitdepth.audio/">Bitdepth Shop →</a>
        ${shopifyNote}
      </div>
    </div>
    ${cards}
  `;
}

function renderOverviewTab() {
  const ov = state.overview;
  if (!ov) return `<div class="card"><p class="muted">Loading overview…</p></div>`;

  const roleSummary = (ov.roles || [])
    .map((r) => `${roleBadge(r.role)} <span class="mono">${esc(r.count)}</span>`)
    .join(' &nbsp; ');

  const catalogRows = (ov.catalog || []).map((c) => `
    <tr>
      <td class="mono">${esc(c.key)}</td>
      <td>${esc(c.name)}</td>
      <td class="mono">${esc(c.release || '—')}</td>
      <td class="mono">${esc(c.skus.join(', '))}</td>
      <td class="mono">${esc(fmtBytes(c.size))}</td>
    </tr>
  `).join('');

  const auditRows = (ov.audit || []).map((a) => `
    <tr>
      <td class="mono">${esc(fmtTime(a.createdAt))}</td>
      <td>${esc(a.actorEmail || 'system')}</td>
      <td class="mono">${esc(a.action)}</td>
      <td>${esc(a.target)}</td>
      <td class="mono">${esc(JSON.stringify(a.metadata))}</td>
    </tr>
  `).join('');

  return `
    <div class="kpi-grid">
      <div class="kpi"><div class="kpi-label">Total Users</div><div class="kpi-value">${esc(ov.totals.users)}</div></div>
      <div class="kpi"><div class="kpi-label">Org Team</div><div class="kpi-value">${esc(ov.totals.orgTeam)}</div></div>
      <div class="kpi"><div class="kpi-label">Active Grants</div><div class="kpi-value">${esc(ov.totals.activeEntitlements)}</div></div>
      <div class="kpi"><div class="kpi-label">Catalog Assets</div><div class="kpi-value">${esc(ov.totals.catalogAssets)}</div></div>
    </div>

    <div class="card">
      <h2>Roles Breakdown</h2>
      <p style="margin:0">${roleSummary || '<span class="muted">None</span>'}</p>
    </div>

    <div class="card">
      <h2>Release Catalog</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th scope="col">Key</th><th scope="col">Product</th><th scope="col">Release</th><th scope="col">SKUs</th><th scope="col">Asset Size</th></tr></thead>
          <tbody>${catalogRows}</tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <h2>Recent Audit Log</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th scope="col">Time</th><th scope="col">Actor</th><th scope="col">Action</th><th scope="col">Target</th><th scope="col">Details</th></tr></thead>
          <tbody>${auditRows || '<tr><td colspan="5" class="muted">No audit events yet.</td></tr>'}</tbody>
        </table>
      </div>
    </div>
  `;
}

function renderUsersTab() {
  const isAdmin = Boolean(state.me?.capabilities?.isAdmin);
  const isOwner = Boolean(state.me?.capabilities?.isOwner);

  const editUser = state.users.find((u) => u.id === state.editingUserId);

  const rows = state.users.map((u) => {
    const prods = (u.entitlements || []).map((e) => `
      <span class="badge">
        ${esc(e.productKey)} (${esc(e.source)})
        ${isAdmin ? `<button class="ghost sm" type="button" style="padding:1px 5px;margin-left:4px;border:0" data-revoke-ent="${esc(e.id)}" aria-label="Revoke ${esc(e.productKey)} for ${esc(u.email)}" title="Revoke">&times;</button>` : ''}
      </span>
    `).join('');

    const canEdit = isAdmin && (u.role !== 'owner' || isOwner);
    return `
      <tr>
        <td>
          <strong>${esc(u.email)}</strong>
          ${u.displayName ? `<div class="muted">${esc(u.displayName)}</div>` : ''}
          ${u.notes ? `<div class="muted">${esc(u.notes)}</div>` : ''}
        </td>
        <td>${roleBadge(u.role)}</td>
        <td>${statusBadge(u.status)}</td>
        <td><div class="pill-list">${prods || '<span class="muted">None</span>'}</div></td>
        <td class="mono">${esc(fmtTime(u.lastLoginAt))}</td>
        <td>
          ${canEdit ? `
            <div class="row-actions">
              <button class="ghost sm" type="button" data-edit-user="${esc(u.id)}">Edit</button>
              <button class="ghost sm" type="button" data-login-link="${esc(u.id)}">15m Link</button>
            </div>
          ` : '<span class="muted">—</span>'}
        </td>
      </tr>
    `;
  }).join('');

  return `
    ${isAdmin ? `
      <div class="card">
        <h2>Create Org Member or User</h2>
        <form id="form-create-user" class="form-grid">
          <div class="field">
            <label for="cu-email">Email</label>
            <input id="cu-email" type="email" required placeholder="teammate@bitdepth.audio">
          </div>
          <div class="field">
            <label for="cu-name">Display Name</label>
            <input id="cu-name" type="text" placeholder="Name or handle">
          </div>
          <div class="field">
            <label for="cu-role">Role</label>
            <select id="cu-role">
              <option value="staff">staff</option>
              <option value="admin">admin</option>
              <option value="artist">artist</option>
              <option value="customer">customer</option>
              ${isOwner ? '<option value="owner">owner</option>' : ''}
            </select>
          </div>
          <div class="field">
            <label for="cu-notes">Notes</label>
            <input id="cu-notes" type="text" placeholder="Department or reason">
          </div>
          <button class="btn" type="submit">Create User</button>
        </form>
      </div>
    ` : ''}

    ${editUser ? `
      <div class="card" style="border-color:color-mix(in srgb, var(--teal) 45%, var(--line))">
        <h3>Edit User: ${esc(editUser.email)}</h3>
        <form id="form-edit-user" class="form-grid">
          <div class="field">
            <label for="eu-name">Display Name</label>
            <input id="eu-name" type="text" value="${esc(editUser.displayName)}">
          </div>
          <div class="field">
            <label for="eu-role">Role</label>
            <select id="eu-role">
              ${['customer', 'artist', 'staff', 'admin', ...(isOwner ? ['owner'] : [])].map((r) => `
                <option value="${esc(r)}" ${editUser.role === r ? 'selected' : ''}>${esc(r)}</option>
              `).join('')}
            </select>
          </div>
          <div class="field">
            <label for="eu-status">Status</label>
            <select id="eu-status">
              <option value="active" ${editUser.status === 'active' ? 'selected' : ''}>active</option>
              <option value="disabled" ${editUser.status === 'disabled' ? 'selected' : ''}>disabled</option>
            </select>
          </div>
          <div class="field">
            <label for="eu-notes">Notes</label>
            <input id="eu-notes" type="text" value="${esc(editUser.notes)}">
          </div>
          <div class="row-actions">
            <button class="btn sm" type="submit">Save</button>
            <button id="btn-revoke-sessions" class="ghost danger sm" type="button">Revoke Sessions</button>
            <button id="btn-cancel-edit" class="ghost sm" type="button">Cancel</button>
          </div>
        </form>
      </div>
    ` : ''}

    <div class="card">
      <div class="toolbar">
        <form id="form-search-users" class="toolbar-left" role="search">
          <input id="u-search" type="text" aria-label="Search users by email or name" placeholder="Search email or name…" value="${esc(state.userSearch)}" style="max-width:260px">
          <select id="u-role-filter" aria-label="Filter users by role" style="max-width:160px">
            <option value="">All roles</option>
            ${['owner', 'admin', 'staff', 'artist', 'customer'].map((r) => `
              <option value="${esc(r)}" ${state.userRoleFilter === r ? 'selected' : ''}>${esc(r)}</option>
            `).join('')}
          </select>
          <button class="ghost sm" type="submit">Filter</button>
        </form>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th scope="col">User</th><th scope="col">Role</th><th scope="col">Status</th><th scope="col">Active Entitlements</th><th scope="col">Last Login</th><th scope="col">Actions</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="6" class="muted">No matching users.</td></tr>'}</tbody>
        </table>
      </div>
    </div>
  `;
}

function renderGrantsTab() {
  return `
    <div class="card">
      <h2>Grant Entitlement</h2>
      <p class="muted">Creates the user account automatically if it does not exist yet.</p>
      <form id="form-grant" class="field" style="gap:12px">
        <div class="form-grid">
          <div class="field">
            <label for="gr-email">User Email</label>
            <input id="gr-email" type="email" required placeholder="artist@example.com">
          </div>
          <div class="field">
            <label for="gr-source">Source</label>
            <select id="gr-source">
              <option value="manual_grant">manual_grant</option>
              <option value="gumroad">gumroad</option>
            </select>
          </div>
          <div class="field">
            <label for="gr-ref">Reference / Order ID</label>
            <input id="gr-ref" type="text" placeholder="Optional sale id or ticket">
          </div>
          <div class="field">
            <label for="gr-note">Note</label>
            <input id="gr-note" type="text" placeholder="Beta tester, press, migration…">
          </div>
        </div>
        <fieldset class="field" style="border:0;padding:0;margin:0">
          <legend class="field-legend">Products</legend>
          <div class="checks">
            <label><input type="checkbox" name="gr-key" value="bloom-all" checked> Bloom (macOS + Windows + Linux)</label>
            <label><input type="checkbox" name="gr-key" value="halflife"> Halflife</label>
            <label><input type="checkbox" name="gr-key" value="bloom"> Bloom macOS only</label>
          </div>
        </fieldset>
        <div><button class="btn" type="submit">Grant Access</button></div>
      </form>
    </div>

    <div class="card">
      <h2>Bulk Import Gumroad Buyers (CSV)</h2>
      <p class="muted">One buyer per line: <code>email,product,sale_id</code> where product is <code>bloom</code>, <code>halflife</code>, or <code>bundle</code>.</p>
      <form id="form-gumroad-csv" class="field" style="gap:12px">
        <label for="gumroad-csv">Buyer CSV rows</label>
        <textarea id="gumroad-csv" placeholder="email,product,sale_id&#10;buyer@example.com,bloom,GR-1001"></textarea>
        <div><button class="btn" type="submit">Import CSV</button></div>
      </form>
    </div>
  `;
}

function renderLookupTab() {
  const res = state.lookupResult;
  const userRows = (res?.users || []).map((u) => `
    <tr>
      <td><strong>${esc(u.email)}</strong>${u.displayName ? ` (${esc(u.displayName)})` : ''}</td>
      <td>${roleBadge(u.role)} ${statusBadge(u.status)}</td>
      <td>${(u.entitlements || []).map((e) => `<span class="badge">${esc(e.productKey)} · ${esc(e.source)} ${esc(e.sourceRef)}</span>`).join(' ') || '<span class="muted">None</span>'}</td>
    </tr>
  `).join('');

  const shopRows = (res?.shopifyOrders || []).map((o) => `
    <tr>
      <td class="mono">${esc(o.name)}</td>
      <td>${esc(o.email)}</td>
      <td><span class="badge ${o.cancelled ? 'danger' : 'teal'}">${esc(o.financialStatus)}${o.cancelled ? ' (CANCELLED)' : ''}</span></td>
      <td class="mono">${esc(o.total)}</td>
      <td class="mono">${esc((o.skus || []).join(', '))}</td>
      <td>${(o.entitledKeys || []).map((k) => `<span class="badge teal">${esc(k)}</span>`).join(' ') || '<span class="muted">None</span>'}</td>
    </tr>
  `).join('');

  return `
    <div class="card">
      <h2>Customer &amp; Order Lookup</h2>
      <form id="form-lookup" class="toolbar-left" role="search" style="margin-bottom:14px">
        <input id="lookup-q" type="text" aria-label="Search customer email, name, or order number" placeholder="Search email, name, or #order…" value="${esc(state.lookupQuery)}" style="max-width:340px">
        <button class="btn sm" type="submit">Search</button>
      </form>
      ${res ? `
        <h3>Local Accounts (${esc((res.users || []).length)})</h3>
        <div class="table-wrap" style="margin-bottom:18px">
          <table>
            <thead><tr><th scope="col">User</th><th scope="col">Role / Status</th><th scope="col">Entitlements</th></tr></thead>
            <tbody>${userRows || '<tr><td colspan="3" class="muted">No matching local accounts.</td></tr>'}</tbody>
          </table>
        </div>
        <h3>Shopify Orders ${res.shopifyConfigured ? `(${esc((res.shopifyOrders || []).length)})` : '(not configured)'}</h3>
        <div class="table-wrap">
          <table>
            <thead><tr><th scope="col">Order</th><th scope="col">Email</th><th scope="col">Status</th><th scope="col">Total</th><th scope="col">SKUs</th><th scope="col">Entitled Keys</th></tr></thead>
            <tbody>${shopRows || '<tr><td colspan="6" class="muted">No matching Shopify orders.</td></tr>'}</tbody>
          </table>
        </div>
      ` : '<p class="muted">Enter an email address or Shopify order number (e.g. <code>#1001</code>).</p>'}
    </div>
  `;
}

function renderProvidersTab() {
  const data = state.providersData;
  if (!data) return `<div class="card"><p class="muted">Loading providers from cmd-ctrl…</p></div>`;

  if (!data.connected) {
    return `
      <div class="card">
        <h2>cmd-ctrl Providers &amp; Google Ads</h2>
        <p class="muted">Set <code>CTRL_API_TOKEN</code> on <code>bitdepth-api</code> to display live Google Ads, Analytics, Business Profile, Cloud, Payments, and OIDC providers managed in cmd-ctrl.</p>
      </div>
    `;
  }

  const s = data.summary || {};
  const q = state.providerSearch.trim().toLowerCase();
  const cat = state.providerFilter;

  const filtered = (data.providers || []).filter((p) => {
    const cats = p.categories || [];
    const hasConn = (p.dependencies || []).some((d) => (d.connections || []).length > 0);
    if (cat === 'google' && p.ref !== 'ctrl:provider/google' && p.ref !== 'ctrl:provider/youtube') return false;
    if (cat === 'connected' && !hasConn) return false;
    if (cat !== 'all' && cat !== 'google' && cat !== 'connected' && !cats.includes(cat)) return false;
    if (q) {
      const hay = `${p.displayName} ${p.summary} ${(p.dependencies || []).map((d) => `${d.name} ${d.summary}`).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const filters = [
    ['all', 'All'],
    ['google', 'Google & YouTube'],
    ['marketing', 'Marketing'],
    ['workspace', 'Workspace'],
    ['identity', 'Identity'],
    ['ai', 'AI'],
    ['connected', 'Connected'],
  ];

  const cards = filtered.map((p) => {
    const catBadges = (p.categories || []).map((c) => `<span class="badge">${esc(c)}</span>`).join(' ');
    const depsHtml = (p.dependencies || []).map((d) => {
      const conns = d.connections || [];
      const connBadges = conns.length
        ? conns.map((c) => `<span class="badge ${c.health === 'ok' ? 'teal' : 'amber'}">${esc(c.ref.replace('ctrl:connection/', ''))}: ${esc(c.health)}</span>`).join(' ')
        : `<span class="badge">no connection yet</span>`;
      const driverBadge = d.driver ? `<span class="badge">${esc(d.driver)}</span>` : '';
      return `
        <tr>
          <td><strong>${esc(d.name)}</strong><div class="muted">${esc(d.summary)}</div></td>
          <td>${driverBadge}</td>
          <td><div class="pill-list">${connBadges}</div></td>
        </tr>
      `;
    }).join('');

    return `
      <div class="card">
        <div class="toolbar">
          <div>
            <h2 style="margin:0 0 6px">${esc(p.displayName)}</h2>
            <p class="muted" style="margin:0">${esc(p.summary)}</p>
          </div>
          <div class="pill-list">${catBadges}</div>
        </div>
        ${depsHtml ? `
          <div class="table-wrap">
            <table>
              <thead><tr><th scope="col">Service / Integration</th><th scope="col">Driver</th><th scope="col">Connections &amp; Health</th></tr></thead>
              <tbody>${depsHtml}</tbody>
            </table>
          </div>
        ` : `<p class="muted" style="margin:0">Provider registered (${esc(p.ref)}). <a href="${esc(p.website)}" target="_blank" rel="noopener">Docs</a></p>`}
      </div>
    `;
  }).join('');

  return `
    <div class="kpi-grid">
      <div class="kpi"><div class="kpi-label">Providers</div><div class="kpi-value">${esc(s.providers ?? 0)}</div></div>
      <div class="kpi"><div class="kpi-label">Integrations</div><div class="kpi-value">${esc(s.dependencies ?? 0)}</div></div>
      <div class="kpi"><div class="kpi-label">Connections</div><div class="kpi-value">${esc(s.connections ?? 0)}</div></div>
      <div class="kpi"><div class="kpi-label">Healthy</div><div class="kpi-value">${esc(s.healthyConnections ?? 0)}</div></div>
    </div>

    <div class="card">
      <div class="toolbar">
        <div class="pill-list" role="group" aria-label="Filter providers by category">
          ${filters.map(([id, label]) => `
            <button class="tab ${cat === id ? 'active' : ''}" type="button" aria-pressed="${cat === id ? 'true' : 'false'}" data-pfilter="${esc(id)}">${esc(label)}</button>
          `).join('')}
        </div>
        <div class="row-actions">
          <input id="p-search" type="text" aria-label="Filter providers and integrations" placeholder="Filter google-ads, stripe…" value="${esc(state.providerSearch)}" style="width:210px">
          <button id="btn-refresh-providers" class="ghost sm" type="button">Refresh from cmd-ctrl</button>
          <a class="btn sm" href="${esc(data.consoleUrl || 'https://app.cmd-ctrl.run')}" target="_blank" rel="noopener">Open cmd-ctrl</a>
        </div>
      </div>
    </div>
    ${cards || '<div class="card"><p class="muted">No matching providers.</p></div>'}
  `;
}

function renderDashboard() {
  updateTopNav();
  const caps = state.me.capabilities;
  const tabs = [{ id: 'downloads', label: 'My Downloads' }];
  if (caps.isStaff) tabs.push({ id: 'overview', label: 'Org Overview' });
  if (caps.isStaff) tabs.push({ id: 'providers', label: 'Providers & Ads' });
  if (caps.isStaff) tabs.push({ id: 'users', label: 'Users & Org Team' });
  if (caps.isAdmin) tabs.push({ id: 'grants', label: 'Grants & Gumroad' });
  if (caps.isStaff) tabs.push({ id: 'lookup', label: 'Order Lookup' });

  if (!tabs.some((t) => t.id === state.activeTab)) {
    state.activeTab = 'downloads';
  }

  let body = '';
  if (state.activeTab === 'downloads') body = renderDownloadsTab();
  else if (state.activeTab === 'overview') body = renderOverviewTab();
  else if (state.activeTab === 'providers') body = renderProvidersTab();
  else if (state.activeTab === 'users') body = renderUsersTab();
  else if (state.activeTab === 'grants') body = renderGrantsTab();
  else if (state.activeTab === 'lookup') body = renderLookupTab();

  document.getElementById('app').innerHTML = `
    <div class="dash-head">
      <div>
        <p class="dash-kicker">BITDEPTH PORTAL</p>
        <h1>Bitdepth Dashboard</h1>
        <p class="dash-sub">Signed in as <strong>${esc(state.me.user.email)}</strong> (${esc(state.me.user.role)})</p>
      </div>
    </div>
    <nav class="tabs" aria-label="Dashboard sections">
      ${tabs.map((t) => `
        <button class="tab ${state.activeTab === t.id ? 'active' : ''}" type="button" aria-current="${state.activeTab === t.id ? 'page' : 'false'}" data-tab="${esc(t.id)}">${esc(t.label)}</button>
      `).join('')}
    </nav>
    <section>${body}</section>
  `;

  bindAuthenticatedHandlers();
}

function bindAuthenticatedHandlers() {
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      state.activeTab = btn.getAttribute('data-tab');
      if (state.activeTab === 'overview' && !state.overview) await loadOverview();
      if (state.activeTab === 'providers' && !state.providersData) await loadProviders();
      if (state.activeTab === 'users') await loadUsers();
      renderDashboard();
    });
  });

  document.querySelectorAll('[data-pfilter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.providerFilter = btn.getAttribute('data-pfilter');
      renderDashboard();
    });
  });

  document.getElementById('p-search')?.addEventListener('input', (ev) => {
    state.providerSearch = ev.target.value;
    renderDashboard();
    const el = document.getElementById('p-search');
    if (el) {
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    }
  });

  document.getElementById('btn-refresh-providers')?.addEventListener('click', async (ev) => {
    ev.target.disabled = true;
    try {
      state.providersData = await apiFetch('/api/v1/admin/providers/refresh', { method: 'POST', body: {} });
      setBanner('info', 'Refreshed live provider catalog from cmd-ctrl.');
      renderDashboard();
    } catch (err) {
      setBanner('err', err.message);
      ev.target.disabled = false;
    }
  });

  document.getElementById('btn-sync-orders')?.addEventListener('click', async (ev) => {
    ev.target.disabled = true;
    try {
      const res = await apiFetch('/api/v1/sync-orders', { method: 'POST', body: {} });
      await loadDownloads();
      setBanner('info', `Synced ${res.syncedOrders} order(s): ${res.granted} granted, ${res.revoked} revoked.`);
      renderDashboard();
    } catch (err) {
      setBanner('err', err.message);
      ev.target.disabled = false;
    }
  });

  document.getElementById('form-create-user')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    try {
      const res = await apiFetch('/api/v1/admin/users', {
        method: 'POST',
        body: {
          email: document.getElementById('cu-email').value.trim(),
          displayName: document.getElementById('cu-name').value.trim(),
          role: document.getElementById('cu-role').value,
          notes: document.getElementById('cu-notes').value.trim(),
        },
      });
      setBanner('info', `Created ${res.user.email} (${res.user.role}).${res.invited ? ' Invite sent.' : ''}`);
      await loadUsers();
      if (state.overview) await loadOverview();
      renderDashboard();
    } catch (err) {
      setBanner('err', err.message);
    }
  });

  document.getElementById('form-search-users')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    state.userSearch = document.getElementById('u-search').value.trim();
    state.userRoleFilter = document.getElementById('u-role-filter').value;
    await loadUsers();
    renderDashboard();
  });

  document.querySelectorAll('[data-edit-user]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.editingUserId = btn.getAttribute('data-edit-user');
      renderDashboard();
    });
  });

  document.getElementById('btn-cancel-edit')?.addEventListener('click', () => {
    state.editingUserId = null;
    renderDashboard();
  });

  document.getElementById('form-edit-user')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    try {
      await apiFetch(`/api/v1/admin/users/${state.editingUserId}`, {
        method: 'PATCH',
        body: {
          displayName: document.getElementById('eu-name').value.trim(),
          role: document.getElementById('eu-role').value,
          status: document.getElementById('eu-status').value,
          notes: document.getElementById('eu-notes').value.trim(),
        },
      });
      state.editingUserId = null;
      setBanner('info', 'User updated.');
      await loadUsers();
      renderDashboard();
    } catch (err) {
      setBanner('err', err.message);
    }
  });

  document.getElementById('btn-revoke-sessions')?.addEventListener('click', async () => {
    try {
      await apiFetch(`/api/v1/admin/users/${state.editingUserId}`, {
        method: 'PATCH',
        body: { revokeSessions: true },
      });
      setBanner('info', 'Active sessions revoked.');
      state.editingUserId = null;
      await loadUsers();
      renderDashboard();
    } catch (err) {
      setBanner('err', err.message);
    }
  });

  document.querySelectorAll('[data-login-link]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-login-link');
      try {
        const res = await apiFetch(`/api/v1/admin/users/${id}/login-link`, { method: 'POST', body: {} });
        let copied = false;
        if (navigator.clipboard?.writeText) {
          try {
            await navigator.clipboard.writeText(res.url);
            copied = true;
          } catch {}
        }
        setBanner('info', copied
          ? '15-minute one-time login link copied to clipboard.'
          : `15-minute login link generated: ${res.url}`);
      } catch (err) {
        setBanner('err', err.message);
      }
    });
  });

  document.querySelectorAll('[data-revoke-ent]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-revoke-ent');
      try {
        await apiFetch(`/api/v1/admin/entitlements/${id}`, { method: 'DELETE' });
        setBanner('info', 'Entitlement revoked.');
        await loadUsers();
        renderDashboard();
      } catch (err) {
        setBanner('err', err.message);
      }
    });
  });

  document.getElementById('form-grant')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const productKeys = Array.from(document.querySelectorAll('input[name="gr-key"]:checked'))
      .map((el) => el.value);
    try {
      const res = await apiFetch('/api/v1/admin/entitlements', {
        method: 'POST',
        body: {
          email: document.getElementById('gr-email').value.trim(),
          productKeys,
          source: document.getElementById('gr-source').value,
          sourceRef: document.getElementById('gr-ref').value.trim(),
          note: document.getElementById('gr-note').value.trim(),
        },
      });
      setBanner('info', `Granted ${res.keys.join(', ')} to ${res.email} (${res.granted} new).`);
      if (state.overview) await loadOverview();
    } catch (err) {
      setBanner('err', err.message);
    }
  });

  document.getElementById('form-gumroad-csv')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    try {
      const res = await apiFetch('/api/v1/admin/import-gumroad', {
        method: 'POST',
        body: { csv: document.getElementById('gumroad-csv').value },
      });
      const errNote = res.errors?.length ? ` Errors: ${res.errors.join('; ')}` : '';
      setBanner('info', `Import complete: ${res.imported} granted, ${res.skipped} already existed.${errNote}`);
      if (state.overview) await loadOverview();
    } catch (err) {
      setBanner('err', err.message);
    }
  });

  document.getElementById('form-lookup')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    state.lookupQuery = document.getElementById('lookup-q').value.trim();
    try {
      state.lookupResult = await apiFetch(`/api/v1/admin/lookup?q=${encodeURIComponent(state.lookupQuery)}`);
      renderDashboard();
    } catch (err) {
      setBanner('err', err.message);
    }
  });
}

async function loadDownloads() {
  const res = await apiFetch('/api/v1/downloads');
  state.downloads = res.downloads || [];
}

async function loadOverview() {
  state.overview = await apiFetch('/api/v1/admin/overview');
}

async function loadProviders() {
  state.providersData = await apiFetch('/api/v1/admin/providers');
}

async function loadUsers() {
  const q = new URLSearchParams();
  if (state.userSearch) q.set('q', state.userSearch);
  if (state.userRoleFilter) q.set('role', state.userRoleFilter);
  const res = await apiFetch(`/api/v1/admin/users?${q.toString()}`);
  state.users = res.users || [];
}

async function bootstrapAuthenticated() {
  state.me = await apiFetch('/api/v1/me');
  await loadDownloads();
  if (state.me.capabilities?.isStaff) {
    await Promise.all([loadOverview(), loadUsers()]);
  }
  renderDashboard();
}

async function init() {
  state.apiBase = await resolveApiBase();

  document.getElementById('btn-logout')?.addEventListener('click', async () => {
    try {
      await apiFetch('/api/v1/auth/logout', { method: 'POST', body: {} });
    } catch {}
    clearPrivateState();
    updateTopNav();
    renderSignIn();
  });

  if (location.hash.startsWith('#verify=')) {
    const token = decodeURIComponent(location.hash.slice('#verify='.length));
    history.replaceState(null, '', location.pathname + location.search);
    try {
      const res = await apiFetch('/api/v1/auth/verify', {
        method: 'POST',
        body: { token },
      });
      if (res.token) saveToken(res.token);
      setBanner('info', 'Signed in.');
    } catch (err) {
      setBanner('err', `Sign-in link invalid or expired: ${err.message}`);
    }
  }

  try {
    state.status = await apiFetch('/api/v1/status');
  } catch {
    state.status = { ok: false };
    updateTopNav();
    renderSignIn();
    return;
  }

  try {
    await bootstrapAuthenticated();
  } catch {
    state.me = null;
    updateTopNav();
    renderSignIn();
  }
}

init();
