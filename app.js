// =========================================================================
// Phần mềm quản lý xe công vụ — Học viện KT&CN An ninh (T07)
// Thiết kế đồng bộ theo bộ giao diện mẫu Học viện • FastAPI • SQLite 12 bảng
// =========================================================================

let TOKEN = localStorage.getItem("t07_token") || null;
let USER = null;
let CURRENT_PAGE = "overview";
let SELECTED_PROPOSAL_ID = null;
let SELECTED_BULK_IDS = new Set();
let SELECTED_REPORT = "vehicles";
let SETTINGS_TAB = "rules";
let FUEL_TAB = "list";
let DISPATCH_TAB = "waiting";
let SHOW_CREATE_FORM = false;
let SEARCH_QUERY = "";
let OVERVIEW_FILTER = { unit: "all", status: "all" };
let SCHEDULE_STATE = { mode: "week", anchorDate: "", focusDate: "", unit: "all", seats: "all" };
let SCHEDULE_CACHE = { bookings: [], pending: [], buffer: 30 };
let PREFILL_PROPOSAL = null;
let MAP_INSTANCE = null;
let MAP_LAYERS = [];
let GPS_TIMER = null;
let OFFLINE_BUFFER = [];
let SIM_IDX = 0;

// Icons (mảnh 1.6px giống bộ ảnh mẫu)
const IC = {
  grid: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
  sig: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><path d="M3 17c3.3-3.3 5-5 6-2 1 3 3-3 5-1s2 3 4 1l3-3"/><path d="M3 21h18"/></svg>`,
  file: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>`,
  car: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><path d="M5 17h14M6 17l-1-5 2.4-5h9.2L19 12l-1 5"/><circle cx="7.5" cy="17" r="1.6"/><circle cx="16.5" cy="17" r="1.6"/></svg>`,
  map: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><path d="M12 21s7-6.8 7-12a7 7 0 1 0-14 0c0 5.2 7 12 7 12Z"/><circle cx="12" cy="9" r="2.4"/></svg>`,
  fuel: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><path d="M3 21h11M5 21V5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v16M14 10h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V9l-3-3"/><path d="M7 8h5"/></svg>`,
  exportDoc: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M10 15h7m0 0-2.5-2.5M17 15l-2.5 2.5"/></svg>`,
  gear: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1Z"/></svg>`,
  bars: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><rect x="4" y="12" width="4" height="8" rx="1"/><rect x="10" y="6" width="4" height="14" rx="1"/><rect x="16" y="9" width="4" height="11" rx="1"/></svg>`,
  users: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><circle cx="9" cy="7" r="3.5"/><path d="M2.5 20v-1.5A4.5 4.5 0 0 1 7 14h4a4.5 4.5 0 0 1 4.5 4.5V20"/><circle cx="17.5" cy="8.5" r="2.5"/><path d="M21.5 20v-1a3.5 3.5 0 0 0-3-3.4"/></svg>`,
  eye: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.8"/></svg>`,
  undo: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.7"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H12"/></svg>`,
  dl: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.7"><path d="M12 4v11m0 0-4-4m4 4 4-4M4 18v1.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V18"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8"><path d="M12 5v14M5 12h14"/></svg>`,
  send: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.7"><path d="m21 3-6.5 18-3.8-7.7L3 9.5Z"/><path d="M21 3 10.7 13.3"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.3 2.3 2.4 4.8-5"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v4.8l3 1.8"/></svg>`,
  circle: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><circle cx="12" cy="12" r="9"/></svg>`,
  warn: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.7"><path d="M12 9v4m0 3.8h.01M10.3 3.9 1.9 18.4A2 2 0 0 0 3.6 21h16.8a2 2 0 0 0 1.7-2.6L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><path d="M12 21.5s7.5-3.8 7.5-9.8V5.2L12 2.5 4.5 5.2v6.5c0 6 7.5 9.8 7.5 9.8Z"/></svg>`,
  calendar: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.6"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2.5v3M8 2.5v3M3 9.5h18M8 13.5h3M13 13.5h3M8 17h3"/></svg>`,
};

const CAP_LABELS = {
  ld_don_vi: "Lãnh đạo đơn vị",
  ban_giam_doc: "Ban Giám đốc",
  phong_7: "Phòng 7 · Đội xe",
};
const KQ_LABELS = {
  dong_y: "Đã ký duyệt",
  ban_hanh: "Đã xếp xe & ban hành",
  tu_choi: "Trả lại",
  da_huy: "Đã hủy",
};

const STATUS_MAP = {
  nhap: { label: "Chưa trình", cls: "s-muted", icon: IC.circle },
  cho_ld_don_vi: { label: "Chờ LĐ đơn vị ký", cls: "s-amber", icon: IC.clock },
  cho_bgd: { label: "Chờ Ban Giám đốc ký", cls: "s-amber", icon: IC.clock },
  cho_dieu_phoi: { label: "Chờ Phòng 7 xếp xe", cls: "s-amber", icon: IC.clock },
  da_ban_hanh: { label: "Đã ban hành Lệnh", cls: "s-green", icon: IC.check },
  dang_thuc_hien: { label: "Đang thực hiện", cls: "s-green", icon: IC.check },
  hoan_thanh: { label: "Hoàn tất", cls: "s-green", icon: IC.check },
  bi_tu_choi: { label: "Trả lại", cls: "s-red", icon: IC.undo },
  da_huy: { label: "Đã hủy", cls: "s-muted", icon: IC.circle },
  san_sang: { label: "Sẵn sàng", cls: "s-green", icon: IC.check },
  dang_chay: { label: "Đang công tác", cls: "s-amber", icon: IC.clock },
  dang_cong_tac: { label: "Đang công tác", cls: "s-amber", icon: IC.clock },
  bao_duong: { label: "Đang bảo dưỡng", cls: "s-red", icon: IC.warn },
  sap_den_han: { label: "Sắp đến hạn", cls: "s-amber", icon: IC.clock },
  hoat_dong: { label: "Đang hoạt động", cls: "s-green", icon: IC.check },
};

function esc(v) {
  return String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function statusTag(code, extra = "") {
  const m = STATUS_MAP[code] || { label: code, cls: "s-muted", icon: IC.circle };
  const txt = extra ? `${m.label}: ${extra}` : m.label;
  return `<span class="status-tag ${m.cls}">${m.icon}<span>${esc(txt)}</span></span>`;
}
function fmtDate(s) {
  if (!s) return "—";
  const clean = String(s).replace("T", " ").trim();
  const m = clean.match(/^(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{2}:\d{2}))?/);
  if (!m) return clean;
  return m[4] ? `${m[3]}/${m[2]}/${m[1]} · ${m[4]}` : `${m[3]}/${m[2]}/${m[1]}`;
}
function fmtShortDate(s) {
  if (!s) return "—";
  const m = String(s).replace("T", " ").match(/^(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{2}:\d{2}))?/);
  if (!m) return s;
  return m[4] ? `${m[3]}/${m[2]} ${m[4]}` : `${m[3]}/${m[2]}/${m[1]}`;
}
function money(v) { return Number(v || 0).toLocaleString("vi-VN") + " đ"; }
function initials(name) {
  const p = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!p.length) return "T7";
  return p.length === 1 ? p[0].slice(0, 2).toUpperCase() : (p[p.length - 2][0] + p[p.length - 1][0]).toUpperCase();
}

function toast(msg, type = "ok") {
  const el = document.createElement("div");
  el.className = "toast-msg " + (type === "err" ? "err" : type === "warn" ? "warn" : "");
  el.textContent = msg;
  document.getElementById("toast-container").appendChild(el);
  setTimeout(() => el.remove(), 3800);
}
function showModal(title, html) {
  document.getElementById("modal-title").textContent = title;
  document.getElementById("modal-body").innerHTML = html;
  document.getElementById("modal-backdrop").classList.remove("hidden");
}
function hideModal() { document.getElementById("modal-backdrop").classList.add("hidden"); }
function closeModal(e) { if (e.target.id === "modal-backdrop") hideModal(); }
function confirmModal(title, message, onYes) {
  showModal(title, `
    <p style="margin:0 0 18px;color:var(--ink-2)">${esc(message)}</p>
    <div style="display:flex;justify-content:flex-end;gap:8px">
      <button type="button" class="btn btn-outline" onclick="hideModal()">Hủy</button>
      <button type="button" id="confirm-yes-btn" class="btn btn-primary">Xác nhận</button>
    </div>
  `);
  document.getElementById("confirm-yes-btn").onclick = () => { hideModal(); onYes(); };
}
function setHeader(title, actionsHtml = "") {
  document.getElementById("page-title").textContent = title;
  document.getElementById("page-actions").innerHTML = actionsHtml;
}

function getRecentExports() {
  try {
    const s = JSON.parse(localStorage.getItem("t07_exports_v4") || "null");
    if (Array.isArray(s) && s.length) return s;
  } catch {}
  return [
    { time: "26/12 09:40", name: "TongHop_PhuongTien_HK1_2026.csv", type: "vehicles" },
    { time: "20/12 15:02", name: "DoiSoat_NhienLieu_HK1_2026.csv", type: "fuel" },
  ];
}
function saveRecentExport(name, type) {
  const d = new Date();
  const pad = n => String(n).padStart(2, "0");
  const list = getRecentExports();
  list.unshift({ time: `${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`, name, type });
  localStorage.setItem("t07_exports_v4", JSON.stringify(list.slice(0, 6)));
}

async function api(url, opts = {}) {
  const headers = Object.assign({ "Content-Type": "application/json" }, opts.headers || {});
  if (TOKEN) headers["Authorization"] = "Bearer " + TOKEN;
  const res = await fetch(url, Object.assign({}, opts, { headers }));
  if (res.status === 401 && !url.includes("/api/login")) {
    logout(true);
    throw new Error("Phiên đăng nhập đã hết hạn");
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) throw new Error((data && data.detail) || `Lỗi ${res.status}`);
  return data;
}

async function downloadAuthFile(url, filename) {
  const res = await fetch(url, { headers: { Authorization: "Bearer " + TOKEN } });
  if (!res.ok) { toast("Không tải được file", "err"); return; }
  const blob = await res.blob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
  toast("Đã xuất file " + filename);
}

// ================= AUTH & ROLE POPOVER =================
function toggleRolePopover(force) {
  const pop = document.getElementById("role-popover");
  if (!pop) return;
  const show = typeof force === "boolean" ? force : pop.classList.contains("hidden");
  pop.classList.toggle("hidden", !show);
  if (show && USER) {
    pop.querySelectorAll(".pop-item").forEach(b => b.classList.toggle("current", b.dataset.u === USER.ten_dang_nhap));
  }
}
document.addEventListener("click", e => {
  const box = document.querySelector(".sidebar-bottom");
  if (box && !box.contains(e.target)) toggleRolePopover(false);
});

async function doLogin(username, password, silent = false) {
  const errEl = document.getElementById("login-error");
  if (errEl) errEl.textContent = "";
  try {
    const res = await api("/api/login", { method: "POST", body: JSON.stringify({ username, password }) });
    TOKEN = res.token;
    USER = res.user;
    localStorage.setItem("t07_token", TOKEN);
    localStorage.removeItem("t07_logged_out");
    toggleRolePopover(false);
    enterApp();
    if (!silent) toast(`Đang dùng vai trò: ${USER.ho_ten} (${USER.ten_vai_tro})`);
  } catch (e) {
    if (errEl) errEl.textContent = e.message;
    if (!silent) toast(e.message, "err");
  }
}
function quickLogin(u) { doLogin(u, "123456"); }
function switchRole(u) { doLogin(u, "123456"); }
function logout() {
  TOKEN = null; USER = null;
  if (GPS_TIMER) { clearInterval(GPS_TIMER); GPS_TIMER = null; }
  localStorage.removeItem("t07_token");
  localStorage.setItem("t07_logged_out", "1");
  document.getElementById("app-view").classList.add("hidden");
  document.getElementById("login-view").classList.remove("hidden");
}

function openChangePwModal() {
  showModal("Đổi mật khẩu", `
    <form class="form-2col" onsubmit="submitChangePw(event)">
      <div class="field span-all"><label>Mật khẩu hiện tại</label><input id="pw-old" type="password" required /></div>
      <div class="field span-all"><label>Mật khẩu mới (tối thiểu 6 ký tự)</label><input id="pw-new" type="password" required minlength="6" /></div>
      <div class="span-all" style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px">
        <button type="button" class="btn btn-outline" onclick="hideModal()">Hủy</button>
        <button type="submit" class="btn btn-primary">Lưu thay đổi</button>
      </div>
    </form>
  `);
}
async function submitChangePw(e) {
  e.preventDefault();
  try {
    const r = await api("/api/change-password", {
      method: "POST",
      body: JSON.stringify({ old_password: document.getElementById("pw-old").value, new_password: document.getElementById("pw-new").value }),
    });
    hideModal();
    toast(r.message);
  } catch (err) { toast(err.message, "err"); }
}

// ================= SIDEBAR MENU THEO VAI TRÒ =================
function menuByRole(role) {
  switch (role) {
    case "phong_7":
      return [
        { id: "overview", label: "Tổng quan", icon: IC.grid },
        { id: "schedule", label: "Lịch sử dụng xe", icon: IC.calendar },
        { id: "proposals", label: "Đề nghị sử dụng xe", icon: IC.file },
        { id: "dispatch", label: "Điều phối xe", icon: IC.car, badge: "pending_dp" },
        { id: "signoff", label: "Trình ký", icon: IC.sig },
        { id: "gps", label: "Giám sát hành trình", icon: IC.map },
        { id: "fuel", label: "Xăng & Bảo dưỡng", icon: IC.fuel },
        { id: "reports", label: "Xuất báo cáo", icon: IC.exportDoc },
        { id: "settings", label: "Cài đặt khác", icon: IC.gear },
      ];
    case "ban_giam_doc":
      return [
        { id: "overview", label: "Tổng quan", icon: IC.grid },
        { id: "schedule", label: "Lịch sử dụng xe", icon: IC.calendar },
        { id: "approvals", label: "Ký duyệt", icon: IC.sig, badge: "pending_bgd" },
        { id: "proposals", label: "Tình hình các đơn vị", icon: IC.bars },
        { id: "gps", label: "Giám sát hành trình", icon: IC.map },
        { id: "reports", label: "Báo cáo", icon: IC.exportDoc },
      ];
    case "ld_don_vi":
      return [
        { id: "overview", label: "Tổng quan", icon: IC.grid },
        { id: "schedule", label: "Lịch sử dụng xe", icon: IC.calendar },
        { id: "approvals", label: "Ký duyệt", icon: IC.sig, badge: "pending_ld" },
        { id: "proposals", label: "Đề nghị của đơn vị", icon: IC.file },
        { id: "signoff", label: "Trình ký", icon: IC.sig },
      ];
    case "nguoi_de_nghi":
      return [
        { id: "proposals", label: "Đề nghị sử dụng xe", icon: IC.file },
        { id: "schedule", label: "Lịch sử dụng xe", icon: IC.calendar },
        { id: "signoff", label: "Trình ký", icon: IC.sig },
        { id: "reports", label: "Xuất báo cáo", icon: IC.exportDoc },
      ];
    case "lai_xe":
      return [
        { id: "driver", label: "Lệnh điều xe của tôi", icon: IC.car },
        { id: "schedule", label: "Lịch sử dụng xe", icon: IC.calendar },
        { id: "driver_fuel", label: "Phiếu đổ nhiên liệu", icon: IC.fuel },
        { id: "driver_history", label: "Lịch sử chuyến đi", icon: IC.file },
      ];
    case "admin":
    default:
      return [
        { id: "overview", label: "Tổng quan", icon: IC.grid },
        { id: "schedule", label: "Lịch sử dụng xe", icon: IC.calendar },
        { id: "settings", label: "Cài đặt khác", icon: IC.gear },
      ];
  }
}

async function updateMenuBadges() {
  try {
    const d = await api("/api/dashboard");
    const k = d.kpi;
    document.querySelectorAll(".menu-link[data-badge]").forEach(btn => {
      const n = Number(k[btn.dataset.badge] || 0);
      const old = btn.querySelector(".menu-count");
      if (old) old.remove();
      if (n > 0) {
        const b = document.createElement("span");
        b.className = "menu-count";
        b.textContent = n;
        btn.appendChild(b);
      }
    });
  } catch {}
}

function enterApp() {
  document.getElementById("login-view").classList.add("hidden");
  document.getElementById("app-view").classList.remove("hidden");
  document.getElementById("user-initials").textContent = initials(USER.ho_ten);
  document.getElementById("user-name").textContent = USER.ho_ten;
  document.getElementById("user-role").textContent = USER.ten_vai_tro;

  const nav = document.getElementById("sidebar-nav");
  nav.innerHTML = "";
  const items = menuByRole(USER.role_code);
  items.forEach(it => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "menu-link";
    btn.dataset.page = it.id;
    if (it.badge) btn.dataset.badge = it.badge;
    btn.innerHTML = `<span class="menu-link-left">${it.icon}<span>${esc(it.label)}</span></span>`;
    btn.onclick = () => navigate(it.id);
    nav.appendChild(btn);
  });

  SETTINGS_TAB = USER.role_code === "admin" ? "users" : "rules";
  SHOW_CREATE_FORM = USER.role_code === "nguoi_de_nghi";
  navigate(items[0].id);
  updateMenuBadges();
}

function navigate(pageId) {
  if (GPS_TIMER) { clearInterval(GPS_TIMER); GPS_TIMER = null; }
  CURRENT_PAGE = pageId;
  SELECTED_BULK_IDS.clear();
  document.querySelectorAll(".menu-link").forEach(b => b.classList.toggle("active", b.dataset.page === pageId));
  const routes = {
    overview: renderOverview,
    schedule: renderSchedule,
    proposals: renderProposals,
    signoff: renderSignoff,
    approvals: renderApprovals,
    dispatch: renderDispatch,
    gps: renderGps,
    fuel: renderFuelMaint,
    reports: renderReports,
    settings: renderSettings,
    driver: renderDriverOrders,
    driver_fuel: renderDriverFuel,
    driver_history: renderDriverHistory,
  };
  if (routes[pageId]) routes[pageId]();
}

// ================= 1. TỔNG QUAN (Giống ảnh mẫu số 5) =================
async function renderOverview() {
  setHeader("Tổng quan");
  const c = document.getElementById("content");
  try {
    const [d, proposals, units] = await Promise.all([api("/api/dashboard"), api("/api/proposals"), api("/api/units")]);
    const k = d.kpi;
    const rows = proposals.filter(p => {
      if (OVERVIEW_FILTER.unit !== "all" && String(p.ma_don_vi) !== OVERVIEW_FILTER.unit) return false;
      if (OVERVIEW_FILTER.status !== "all" && p.trang_thai !== OVERVIEW_FILTER.status) return false;
      return true;
    });

    let notices = "";
    d.fuel_alerts.forEach(a => {
      notices += `<div class="notice red">${IC.warn}<span>Xe <b>${esc(a.bien_kiem_soat)}</b> ngày ${fmtDate(a.ngay_do)} đổ ${a.so_lit} lít — vượt định mức GPS <b>+${a.chenh_lech_dinh_muc}%</b>.</span></div>`;
    });
    d.expiring_vehicles.forEach(v => {
      notices += `<div class="notice amber">${IC.clock}<span>Xe <b>${esc(v.bien_kiem_soat)}</b> (${esc(v.loai_xe)}) sắp đến hạn đăng kiểm vào ngày <b>${fmtDate(v.han_dang_kiem)}</b>.</span></div>`;
    });

    const pctReady = k.total_vehicles ? Math.round((k.ready_vehicles / k.total_vehicles) * 100) : 0;
    const doneCount = rows.filter(r => r.trang_thai === "hoan_thanh").length;
    const totalSeats = rows.reduce((s, r) => s + Number(r.so_nguoi || 0), 0);

    c.innerHTML = `
      <div class="filters-row">
        <div class="field">
          <label>Học kỳ / Giai đoạn</label>
          <select><option>HK1 · Năm học 2026 - 2027</option><option>HK2 · Năm học 2026 - 2027</option></select>
        </div>
        <div class="field">
          <label>Đơn vị</label>
          <select onchange="OVERVIEW_FILTER.unit=this.value; renderOverview()">
            <option value="all">Tất cả các đơn vị</option>
            ${units.map(u => `<option value="${u.ma_don_vi}" ${OVERVIEW_FILTER.unit === String(u.ma_don_vi) ? "selected" : ""}>${esc(u.ten_don_vi)}</option>`).join("")}
          </select>
        </div>
        <div class="field">
          <label>Trạng thái ký</label>
          <select onchange="OVERVIEW_FILTER.status=this.value; renderOverview()">
            <option value="all">Tất cả trạng thái</option>
            <option value="cho_ld_don_vi" ${OVERVIEW_FILTER.status === "cho_ld_don_vi" ? "selected" : ""}>Chờ LĐ đơn vị ký</option>
            <option value="cho_bgd" ${OVERVIEW_FILTER.status === "cho_bgd" ? "selected" : ""}>Chờ Ban Giám đốc ký</option>
            <option value="cho_dieu_phoi" ${OVERVIEW_FILTER.status === "cho_dieu_phoi" ? "selected" : ""}>Chờ Phòng 7 xếp xe</option>
            <option value="dang_thuc_hien" ${OVERVIEW_FILTER.status === "dang_thuc_hien" ? "selected" : ""}>Đang thực hiện</option>
            <option value="hoan_thanh" ${OVERVIEW_FILTER.status === "hoan_thanh" ? "selected" : ""}>Hoàn tất</option>
          </select>
        </div>
      </div>

      <div class="metrics-grid">
        <div class="metric-box"><span class="m-label">Tổng phương tiện</span><span class="m-val">${k.total_vehicles}</span></div>
        <div class="metric-box"><span class="m-label">Xe sẵn sàng</span><span class="m-val">${k.ready_vehicles} · ${pctReady}%</span></div>
        <div class="metric-box"><span class="m-label">Phiếu chờ xử lý</span><span class="m-val">${k.pending_total}</span></div>
        <div class="metric-box"><span class="m-label">Chuyến đang chạy (GPS)</span><span class="m-val">${k.active_trips}</span></div>
        <div class="metric-box"><span class="m-label">Hoàn tất trong kỳ</span><span class="m-val">${doneCount}</span></div>
        <div class="metric-box"><span class="m-label">Cảnh báo xăng / đăng kiểm</span><span class="m-val ${(k.fuel_alert_count + k.expiring_count) ? "red" : ""}">${k.fuel_alert_count + k.expiring_count}</span></div>
      </div>

      ${notices}

      <div class="section-head"><h3>Tình hình điều xe các đơn vị</h3></div>
      <div class="clean-table-wrap">
        <table class="clean-table">
          <thead>
            <tr><th>Đơn vị</th><th>Người đề nghị</th><th>Nội dung công tác</th><th class="center">Số xe</th><th class="center">Số người</th><th>Ngày đi</th><th>Trạng thái ký</th></tr>
          </thead>
          <tbody>
            ${rows.map(p => `
              <tr style="cursor:pointer" onclick="openProposalQuick(${p.ma_phieu})" title="Bấm để xem tiến trình trình ký">
                <td>${esc(p.ten_don_vi)}</td>
                <td>${esc(p.nguoi_de_nghi_ten)}</td>
                <td>${esc(p.noi_dung_cong_tac)}</td>
                <td class="center">${p.so_xe}</td>
                <td class="center">${p.so_nguoi}</td>
                <td>${fmtDate(p.tg_di_du_kien)}</td>
                <td>${statusTag(p.trang_thai)}</td>
              </tr>`).join("")}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="3">Toàn học viện · ${rows.length} đề nghị</td>
              <td class="center">${rows.reduce((s, r) => s + Number(r.so_xe || 0), 0)}</td>
              <td class="center">${totalSeats}</td>
              <td colspan="2">Hoàn tất: ${doneCount}/${rows.length}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    `;
  } catch (e) { c.innerHTML = `<div class="notice red">${esc(e.message)}</div>`; }
}

function openProposalQuick(pid) {
  SELECTED_PROPOSAL_ID = pid;
  const items = menuByRole(USER.role_code);
  if (items.some(i => i.id === "signoff")) navigate("signoff");
  else api("/api/proposals").then(list => {
    const found = list.find(x => x.ma_phieu === pid);
    if (found) showProposalModal(found);
  });
}

// ================= 2. ĐỀ NGHỊ SỬ DỤNG XE (Giống ảnh mẫu số 10 — form trực tiếp trên trang) =================
async function renderProposals() {
  const canCreate = ["nguoi_de_nghi", "ld_don_vi", "phong_7"].includes(USER.role_code);
  setHeader(
    USER.role_code === "ban_giam_doc" ? "Tình hình các đơn vị" : "Đề nghị sử dụng xe",
    `<div style="display:flex;gap:8px;align-items:center">
      <button class="btn btn-outline" onclick="navigate('schedule')">${IC.calendar}<span>Xem lịch xe</span></button>
      ${canCreate ? `<button class="btn btn-primary" onclick="SHOW_CREATE_FORM=!SHOW_CREATE_FORM; renderProposals()">${IC.plus}<span>${SHOW_CREATE_FORM ? "Thu gọn biểu mẫu" : "Lập đề nghị mới"}</span></button>` : ""}
    </div>`
  );
  const c = document.getElementById("content");
  const rows = await api("/api/proposals");
  const filtered = rows.filter(p => !SEARCH_QUERY || (p.noi_dung_cong_tac + " " + p.nguoi_de_nghi_ten + " " + p.ten_don_vi).toLowerCase().includes(SEARCH_QUERY.toLowerCase()));

  const pre = PREFILL_PROPOSAL;
  PREFILL_PROPOSAL = null;
  const d = (pre && pre.date) ? pre.date : new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10);
  const preSeats = (pre && pre.seats) ? Number(pre.seats) : 7;

  c.innerHTML = `
    ${canCreate && SHOW_CREATE_FORM ? `
    <div class="card-box">
      <div class="card-box-title"><span>+ Thêm đề nghị sử dụng xe ô tô (Phần I – Mẫu Lệnh điều xe)</span></div>
      <form class="form-3col" onsubmit="submitProposalInline(event, false)">
        <div class="field span-all">
          <label>Nội dung công tác *</label>
          <input id="p-nd" required placeholder="Ví dụ: Làm việc chuyên môn tại Cục Công nghệ thông tin - Bộ Công an" />
        </div>
        <div class="field">
          <label>Số xe đề xuất *</label>
          <input id="p-soxe" type="number" min="1" value="1" required />
        </div>
        <div class="field">
          <label>Loại chỗ ngồi *</label>
          <select id="p-socho">
            <option value="5" ${preSeats === 5 ? "selected" : ""}>Xe 5 chỗ</option>
            <option value="7" ${preSeats === 7 ? "selected" : ""}>Xe 7 chỗ</option>
            <option value="12" ${preSeats === 12 ? "selected" : ""}>Xe 12 chỗ</option>
            <option value="16" ${preSeats === 16 ? "selected" : ""}>Xe 16 chỗ</option>
          </select>
        </div>
        <div class="field">
          <label>Số người đi *</label>
          <input id="p-songuoi" type="number" min="1" value="5" required />
        </div>
        <div class="field">
          <label>Thời gian đi *</label>
          <input id="p-di" type="datetime-local" value="${d}T07:30" required />
        </div>
        <div class="field">
          <label>Thời gian về *</label>
          <input id="p-ve" type="datetime-local" value="${d}T16:30" required />
        </div>
        <div class="field">
          <label>Đơn vị đề xuất</label>
          <input value="${esc(USER.ten_don_vi)}" disabled />
        </div>
        <div class="field">
          <label>Lộ trình đưa đi *</label>
          <input id="p-ltdi" value="Học viện (Bắc Ninh) → Hà Nội" required />
        </div>
        <div class="field">
          <label>Lộ trình đưa về *</label>
          <input id="p-ltve" value="Hà Nội → Học viện (Bắc Ninh)" required />
        </div>
        <div style="display:flex;align-items:flex-end;justify-content:flex-end;gap:8px">
          <button type="button" class="btn btn-outline" onclick="submitProposalInline(event, true)">Lưu nháp</button>
          <button type="submit" class="btn btn-primary">${IC.send}<span>Trình ký</span></button>
        </div>
      </form>
    </div>` : ""}

    <div class="section-head" style="margin-top:0">
      <h3>Đề nghị đã ghi · ${filtered.length}</h3>
      <input class="search-input" placeholder="Tìm nội dung, người lập..." value="${esc(SEARCH_QUERY)}" oninput="SEARCH_QUERY=this.value; renderProposals()" />
    </div>

    <div class="clean-table-wrap">
      <table class="clean-table">
        <thead>
          <tr><th>Mã</th><th>Đơn vị</th><th>Người sử dụng</th><th>Nội dung công tác</th><th>Thời gian đi</th><th>Trạng thái</th><th class="num"></th></tr>
        </thead>
        <tbody>
          ${filtered.length === 0 ? `<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:26px">Chưa có đề nghị nào khớp tìm kiếm.</td></tr>` :
          filtered.map(p => `
            <tr>
              <td>#${p.ma_phieu}</td>
              <td>${esc(p.ten_don_vi)}</td>
              <td>${esc(p.nguoi_de_nghi_ten)}<span class="sub-line">${p.so_xe} xe · ${p.so_cho} chỗ · ${p.so_nguoi} người</span></td>
              <td>${esc(p.noi_dung_cong_tac)}<span class="sub-line">${esc(p.lo_trinh_di)}</span></td>
              <td style="white-space:nowrap">${fmtDate(p.tg_di_du_kien)}</td>
              <td>${statusTag(p.trang_thai)}</td>
              <td><div class="actions-cell">
                <button class="btn btn-eye" title="Xem chi tiết" onclick='showProposalModal(${JSON.stringify(p).replace(/'/g, "&apos;")})'>${IC.eye}</button>
                ${p.orders && p.orders[0] ? `<button class="btn btn-outline btn-sm" onclick="downloadAuthFile('/api/orders/${p.orders[0].ma_lenh}/docx', 'Lenh_dieu_xe_${p.orders[0].ma_lenh}_T07.docx')">${IC.dl}<span>Lệnh T07</span></button>` : ""}
                ${["nhap", "cho_ld_don_vi"].includes(p.trang_thai) && (p.ma_nguoi_de_nghi === USER.ma_nguoi_dung || USER.role_code === "phong_7") ? `<button class="btn btn-outline btn-sm" onclick="askCancelProposal(${p.ma_phieu})">${IC.undo}<span>Rút lại</span></button>` : ""}
              </div></td>
            </tr>`).join("")}
        </tbody>
      </table>
    </div>
  `;
}

async function submitProposalInline(e, saveDraft) {
  if (e && e.preventDefault) e.preventDefault();
  try {
    const body = {
      noi_dung_cong_tac: document.getElementById("p-nd").value,
      so_xe: Number(document.getElementById("p-soxe").value),
      so_cho: Number(document.getElementById("p-socho").value),
      so_nguoi: Number(document.getElementById("p-songuoi").value),
      tg_di_du_kien: document.getElementById("p-di").value,
      tg_ve_du_kien: document.getElementById("p-ve").value,
      lo_trinh_di: document.getElementById("p-ltdi").value,
      lo_trinh_ve: document.getElementById("p-ltve").value,
      save_draft: saveDraft,
    };
    const r = await api("/api/proposals", { method: "POST", body: JSON.stringify(body) });
    SELECTED_PROPOSAL_ID = r.ma_phieu;
    SHOW_CREATE_FORM = false;
    toast(`Đã lưu đề nghị #${r.ma_phieu}`);
    updateMenuBadges();
    renderProposals();
  } catch (err) { toast(err.message, "err"); }
}

function askCancelProposal(pid) {
  confirmModal(`Rút lại đề nghị #${pid}`, `Bạn có chắc muốn rút lại / hủy Phiếu đề nghị #${pid} không?`, async () => {
    try {
      const r = await api(`/api/proposals/${pid}`, { method: "DELETE" });
      toast(r.message);
      updateMenuBadges();
      navigate(CURRENT_PAGE);
    } catch (err) { toast(err.message, "err"); }
  });
}

function showProposalModal(p) {
  const hist = (p.approvals || []).map(a => `
    <div class="kv-line">
      <span>${esc(CAP_LABELS[a.cap_duyet] || a.cap_duyet)} · ${esc(a.nguoi_duyet_ten)}</span>
      <span><b>${esc(KQ_LABELS[a.ket_qua] || a.ket_qua)}</b> (${fmtShortDate(a.thoi_gian)})${a.y_kien ? `<span class="sub-line">${esc(a.y_kien)}</span>` : ""}</span>
    </div>`).join("") || `<p style="color:var(--muted);margin:6px 0">Chưa có lịch sử ký duyệt.</p>`;

  showModal(`Phiếu đề nghị #${p.ma_phieu}`, `
    <div class="kv-line"><span>Đơn vị</span><strong>${esc(p.ten_don_vi)}</strong></div>
    <div class="kv-line"><span>Người đề nghị</span><strong>${esc(p.nguoi_de_nghi_cap_bac || "")} ${esc(p.nguoi_de_nghi_ten)}</strong></div>
    <div class="kv-line"><span>Nội dung công tác</span><strong>${esc(p.noi_dung_cong_tac)}</strong></div>
    <div class="kv-line"><span>Phương tiện đề xuất</span><strong>${p.so_xe} xe · ${p.so_cho} chỗ · ${p.so_nguoi} người đi</strong></div>
    <div class="kv-line"><span>Thời gian đi – về</span><strong>${fmtDate(p.tg_di_du_kien)} → ${fmtDate(p.tg_ve_du_kien)}</strong></div>
    <div class="kv-line"><span>Lộ trình</span><strong>${esc(p.lo_trinh_di)}</strong></div>
    <div class="kv-line"><span>Trạng thái hiện tại</span><span>${statusTag(p.trang_thai)}</span></div>
    <div class="section-head" style="margin-bottom:4px"><h3>Lịch sử ký duyệt</h3></div>
    ${hist}
  `);
}

// ================= 3. TRÌNH KÝ (Giống hệt ảnh mẫu số 11) =================
async function renderSignoff() {
  setHeader("Trình ký", `<button class="btn btn-primary" onclick="SHOW_CREATE_FORM=true; navigate('proposals')">${IC.send}<span>Trình ký mới</span></button>`);
  const c = document.getElementById("content");
  const rows = await api("/api/proposals");
  if (!rows.length) {
    c.innerHTML = `<div class="card-box">Chưa có hồ sơ trình ký nào.</div>`;
    return;
  }
  const cur = rows.find(r => r.ma_phieu === SELECTED_PROPOSAL_ID) || rows[0];
  SELECTED_PROPOSAL_ID = cur.ma_phieu;

  const findLast = cap => (cur.approvals || []).slice().reverse().find(a => a.cap_duyet === cap);
  const aLd = findLast("ld_don_vi");
  const aBgd = findLast("ban_giam_doc");
  const aP7 = findLast("phong_7");
  const ord = (cur.orders && cur.orders[0]) || null;

  const stepCls = (ok, ret, wait) => ret ? "returned" : ok ? "done" : wait ? "waiting" : "";
  const stepIcon = (ok, ret, wait) => ret ? `<span class="s-red">${IC.undo}</span>` : ok ? `<span class="s-green">${IC.check}</span>` : wait ? `<span class="s-amber">${IC.clock}</span>` : `<span class="s-muted">${IC.circle}</span>`;

  const s2 = stepCls(aLd && aLd.ket_qua === "dong_y", aLd && aLd.ket_qua === "tu_choi", cur.trang_thai === "cho_ld_don_vi");
  const s3 = stepCls(aBgd && aBgd.ket_qua === "dong_y", aBgd && aBgd.ket_qua === "tu_choi", cur.trang_thai === "cho_bgd");
  const s4 = stepCls(Boolean(aP7), false, cur.trang_thai === "cho_dieu_phoi");

  const lastNote = (cur.approvals && cur.approvals.length && cur.approvals[cur.approvals.length - 1].y_kien)
    || `Kính trình Lãnh đạo đơn vị và Ban Giám đốc xem xét, phê duyệt phương tiện phục vụ công tác.`;

  c.innerHTML = `
    <div class="filters-row">
      <div class="field" style="grid-column:1 / 3">
        <label>Hồ sơ đề nghị xe</label>
        <select onchange="SELECTED_PROPOSAL_ID=Number(this.value); renderSignoff()">
          ${rows.map(r => `<option value="${r.ma_phieu}" ${r.ma_phieu === cur.ma_phieu ? "selected" : ""}>Phiếu #${r.ma_phieu} · ${esc(r.ten_don_vi)} · ${esc(r.noi_dung_cong_tac.slice(0, 58))}</option>`).join("")}
        </select>
      </div>
      <div class="field">
        <label>Năm học</label>
        <select><option>2026 - 2027</option></select>
      </div>
    </div>

    <div class="card-box">
      <div class="card-box-title">
        <span>Lệnh điều xe · Phiếu #${cur.ma_phieu} · ${esc(cur.ten_don_vi)}</span>
        ${statusTag(cur.trang_thai)}
      </div>
      <div class="stepper-grid">
        <div class="step-item done">
          <span class="s-green">${IC.check}</span>
          <div><b>Cán bộ trình ký</b><small>${esc(cur.nguoi_de_nghi_ten)} · ${fmtShortDate(cur.ngay_tao)}</small></div>
        </div>
        <div class="step-sep">›</div>
        <div class="step-item ${s2}">
          ${stepIcon(aLd && aLd.ket_qua === "dong_y", aLd && aLd.ket_qua === "tu_choi", cur.trang_thai === "cho_ld_don_vi")}
          <div><b>Lãnh đạo đơn vị</b><small>${aLd ? `${esc(aLd.nguoi_duyet_ten)} · ${fmtShortDate(aLd.thoi_gian)}` : "đang chờ"}</small></div>
        </div>
        <div class="step-sep">›</div>
        <div class="step-item ${s3}">
          ${stepIcon(aBgd && aBgd.ket_qua === "dong_y", aBgd && aBgd.ket_qua === "tu_choi", cur.trang_thai === "cho_bgd")}
          <div><b>Ban Giám đốc ký</b><small>${aBgd ? `${esc(aBgd.nguoi_duyet_ten)} · ${fmtShortDate(aBgd.thoi_gian)}` : "chờ trình"}</small></div>
        </div>
        <div class="step-sep">›</div>
        <div class="step-item ${s4}">
          ${stepIcon(Boolean(aP7), false, cur.trang_thai === "cho_dieu_phoi")}
          <div><b>Phòng 7 điều xe</b><small>${ord ? `${esc(ord.bien_kiem_soat)} · ${esc(ord.lai_xe_ten)}` : "chờ xếp xe"}</small></div>
        </div>
      </div>
    </div>

    <div class="split-2">
      <div class="card-box" style="margin-bottom:0">
        <div class="card-box-title"><span>Nội dung trình ký</span></div>
        <div class="kv-line"><span>Số lượng đề xuất</span><strong>${cur.so_xe} xe · ${cur.so_cho} chỗ ngồi</strong></div>
        <div class="kv-line"><span>Số cán bộ đi</span><strong>${cur.so_nguoi} người</strong></div>
        <div class="kv-line"><span>Thời gian đi</span><strong>${fmtDate(cur.tg_di_du_kien)}</strong></div>
        <div class="kv-line"><span>Thời gian về</span><strong>${fmtDate(cur.tg_ve_du_kien)}</strong></div>
        <div class="kv-line"><span>File đính kèm</span>
          <span>${ord
            ? `<button class="doc-chip" onclick="downloadAuthFile('/api/orders/${ord.ma_lenh}/docx', 'Lenh_dieu_xe_${ord.ma_lenh}_T07.docx')">${IC.file}<span>Lenh_dieu_xe_${ord.ma_lenh}_T07.docx</span></button>`
            : `<span style="color:var(--muted)">Sinh tự động khi Phòng 7 ban hành</span>`}</span>
        </div>
      </div>

      <div class="card-box" style="margin-bottom:0;display:flex;flex-direction:column;justify-content:space-between">
        <div class="field">
          <label style="font-weight:600;color:var(--ink);font-size:14px;margin-bottom:10px">Ý kiến trình ký / phê duyệt</label>
          <textarea readonly>${esc(lastNote)}</textarea>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px">
          ${["nhap", "cho_ld_don_vi"].includes(cur.trang_thai) ? `<button class="btn btn-outline" onclick="askCancelProposal(${cur.ma_phieu})">${IC.undo}<span>Rút lại</span></button>` : ""}
        </div>
      </div>
    </div>

    <div class="section-head"><h3>Lịch sử trình ký</h3></div>
    <div class="clean-table-wrap">
      <table class="clean-table">
        <thead><tr><th>Hồ sơ đề nghị</th><th>Ngày trình</th><th>Lãnh đạo ĐV</th><th>Ban Giám đốc</th><th>Kết quả</th></tr></thead>
        <tbody>
          ${rows.map(r => {
            const ld = (r.approvals || []).find(a => a.cap_duyet === "ld_don_vi");
            const bg = (r.approvals || []).find(a => a.cap_duyet === "ban_giam_doc");
            const rej = (r.approvals || []).slice().reverse().find(a => a.ket_qua === "tu_choi");
            return `<tr style="cursor:pointer" onclick="SELECTED_PROPOSAL_ID=${r.ma_phieu}; renderSignoff()">
              <td>Phiếu #${r.ma_phieu} · ${esc(r.noi_dung_cong_tac.slice(0, 48))}</td>
              <td>${fmtDate(r.ngay_tao.slice(0, 10))}</td>
              <td>${ld ? `${ld.ket_qua === "dong_y" ? "Đã ký" : "Trả lại"} ${fmtShortDate(ld.thoi_gian).slice(0, 5)}` : "—"}</td>
              <td>${bg ? `${bg.ket_qua === "dong_y" ? "Đã ký" : "Trả lại"} ${fmtShortDate(bg.thoi_gian).slice(0, 5)}` : "—"}</td>
              <td>${r.trang_thai === "bi_tu_choi" && rej ? statusTag("bi_tu_choi", rej.y_kien) : statusTag(r.trang_thai)}</td>
            </tr>`;
          }).join("")}
        </tbody>
      </table>
    </div>
  `;
}

// ================= 4. KÝ DUYỆT (Giống hệt ảnh mẫu số 6) =================
async function renderApprovals() {
  const waitingState = USER.role_code === "ld_don_vi" ? "cho_ld_don_vi" : "cho_bgd";
  const rows = await api(`/api/proposals?trang_thai=${waitingState}`);
  setHeader("Ký duyệt", `<button id="bulk-btn" class="btn btn-primary" ${SELECTED_BULK_IDS.size ? "" : "disabled"} onclick="bulkApprove()">${IC.sig}<span>Ký duyệt đã chọn (${SELECTED_BULK_IDS.size})</span></button>`);
  const c = document.getElementById("content");
  const allChecked = rows.length > 0 && rows.every(r => SELECTED_BULK_IDS.has(r.ma_phieu));

  c.innerHTML = `
    <div class="section-head" style="margin-top:0"><h3>Văn bản chờ ký · ${rows.length}</h3></div>
    ${rows.length === 0 ? `<div class="card-box" style="color:var(--muted)">Hiện không có đề nghị nào đang chờ cấp của bạn ký duyệt.</div>` : `
    <div class="clean-table-wrap">
      <table class="clean-table">
        <thead>
          <tr>
            <th class="chk-cell"><input type="checkbox" ${allChecked ? "checked" : ""} onchange="toggleAllBulk(this.checked, [${rows.map(r => r.ma_phieu).join(",")}])" /></th>
            <th>Văn bản</th>
            <th>Đơn vị</th>
            <th>Người trình</th>
            <th>Ngày trình</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(p => `
            <tr>
              <td class="chk-cell"><input type="checkbox" ${SELECTED_BULK_IDS.has(p.ma_phieu) ? "checked" : ""} onchange="toggleOneBulk(${p.ma_phieu}, this.checked)" /></td>
              <td>Đề nghị xe #${p.ma_phieu} · ${esc(p.noi_dung_cong_tac)}</td>
              <td>${esc(p.ten_don_vi)}</td>
              <td>${esc(p.nguoi_de_nghi_ten)}</td>
              <td>${fmtDate(p.ngay_tao.slice(0, 10))}</td>
              <td><div class="actions-cell">
                <button class="btn btn-eye" title="Xem chi tiết" onclick='showProposalModal(${JSON.stringify(p).replace(/'/g, "&apos;")})'>${IC.eye}</button>
                <button class="btn btn-outline btn-sm" onclick="openReturnModal(${p.ma_phieu})">${IC.undo}<span>Trả lại</span></button>
                <button class="btn btn-primary btn-sm" onclick="signOne(${p.ma_phieu})">${IC.sig}<span>Ký duyệt</span></button>
              </div></td>
            </tr>`).join("")}
        </tbody>
      </table>
    </div>`}
  `;
}

function toggleOneBulk(id, checked) {
  if (checked) SELECTED_BULK_IDS.add(id); else SELECTED_BULK_IDS.delete(id);
  const b = document.getElementById("bulk-btn");
  if (b) { b.disabled = !SELECTED_BULK_IDS.size; b.innerHTML = `${IC.sig}<span>Ký duyệt đã chọn (${SELECTED_BULK_IDS.size})</span>`; }
}
function toggleAllBulk(checked, ids) {
  SELECTED_BULK_IDS = checked ? new Set(ids) : new Set();
  renderApprovals();
}
async function signOne(pid) {
  try {
    await api(`/api/proposals/${pid}/approve`, { method: "POST", body: JSON.stringify({ action: "dong_y", y_kien: "Nhất trí phê duyệt" }) });
    SELECTED_BULK_IDS.delete(pid);
    toast(`Đã ký duyệt đề nghị #${pid}`);
    updateMenuBadges();
    renderApprovals();
  } catch (e) { toast(e.message, "err"); }
}
async function bulkApprove() {
  if (!SELECTED_BULK_IDS.size) return;
  try {
    const r = await api("/api/proposals/bulk-approve", { method: "POST", body: JSON.stringify({ ids: [...SELECTED_BULK_IDS], y_kien: "Ký duyệt hàng loạt" }) });
    SELECTED_BULK_IDS.clear();
    toast(r.message);
    updateMenuBadges();
    renderApprovals();
  } catch (e) { toast(e.message, "err"); }
}
function openReturnModal(pid) {
  showModal(`Trả lại đề nghị #${pid}`, `
    <form onsubmit="submitReturn(event, ${pid})">
      <div class="field"><label>Lý do trả lại (bắt buộc) *</label><textarea id="ret-reason" required placeholder="Ghi rõ nội dung cần bổ sung hoặc điều chỉnh..."></textarea></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px">
        <button type="button" class="btn btn-outline" onclick="hideModal()">Hủy</button>
        <button type="submit" class="btn btn-danger-soft">Trả lại đơn vị</button>
      </div>
    </form>
  `);
}
async function submitReturn(e, pid) {
  e.preventDefault();
  try {
    await api(`/api/proposals/${pid}/approve`, { method: "POST", body: JSON.stringify({ action: "tu_choi", y_kien: document.getElementById("ret-reason").value }) });
    hideModal();
    toast(`Đã trả lại đề nghị #${pid}`, "warn");
    updateMenuBadges();
    renderApprovals();
  } catch (err) { toast(err.message, "err"); }
}

// ================= 5. ĐIỀU PHỐI XE =================
async function renderDispatch(tab) {
  if (tab) DISPATCH_TAB = tab;
  setHeader("Điều phối xe");
  const c = document.getElementById("content");
  const [waiting, orders] = await Promise.all([api("/api/proposals?trang_thai=cho_dieu_phoi"), api("/api/orders")]);

  const tableHtml = DISPATCH_TAB === "waiting" ? `
    ${waiting.length === 0 ? `<div class="card-box" style="color:var(--muted)">Tất cả phiếu đã duyệt đều đã được bố trí phương tiện.</div>` : `
    <div class="clean-table-wrap">
      <table class="clean-table">
        <thead><tr><th>Phiếu</th><th>Đơn vị</th><th>Nội dung công tác</th><th>Yêu cầu</th><th>Thời gian đi – về</th><th></th></tr></thead>
        <tbody>
          ${waiting.map(p => `
            <tr>
              <td>#${p.ma_phieu}</td>
              <td>${esc(p.ten_don_vi)}</td>
              <td>${esc(p.noi_dung_cong_tac)}</td>
              <td>${p.so_xe} xe · ≥${p.so_cho} chỗ</td>
              <td>${fmtDate(p.tg_di_du_kien)}<span class="sub-line">→ ${fmtDate(p.tg_ve_du_kien)}</span></td>
              <td><div class="actions-cell">
                <button class="btn btn-primary btn-sm" onclick='openDispatchModal(${JSON.stringify(p).replace(/'/g, "&apos;")})'>${IC.car}<span>Xếp xe &amp; Ban hành</span></button>
              </div></td>
            </tr>`).join("")}
        </tbody>
      </table>
    </div>`}` : `
    <div class="clean-table-wrap">
      <table class="clean-table">
        <thead><tr><th>Số lệnh</th><th>Đơn vị</th><th>Phương tiện</th><th>Lái xe</th><th>Khung giờ khóa (+đệm)</th><th>Trạng thái</th><th></th></tr></thead>
        <tbody>
          ${orders.map(o => `
            <tr>
              <td>#${o.ma_lenh}</td>
              <td>${esc(o.ten_don_vi)}<span class="sub-line">${esc(o.noi_dung_cong_tac.slice(0, 44))}</span></td>
              <td><b>${esc(o.bien_kiem_soat)}</b><span class="sub-line">${esc(o.loai_xe)}</span></td>
              <td>${esc(o.lai_xe_ten)}</td>
              <td>${fmtDate(o.khoa_bat_dau)}<span class="sub-line">→ ${fmtDate(o.khoa_ket_thuc)}</span></td>
              <td>${statusTag(o.trang_thai)}</td>
              <td><div class="actions-cell">
                <button class="btn btn-outline btn-sm" onclick="downloadAuthFile('/api/orders/${o.ma_lenh}/docx', 'Lenh_dieu_xe_${o.ma_lenh}_T07.docx')">${IC.dl}<span>Mẫu T07</span></button>
                ${o.trang_thai === "da_ban_hanh" ? `<button class="btn btn-danger-soft btn-sm" onclick="askCancelOrder(${o.ma_lenh})">Hủy lệnh</button>` : ""}
              </div></td>
            </tr>`).join("")}
        </tbody>
      </table>
    </div>`;

  c.innerHTML = `
    <div class="tab-bar">
      <button class="tab-link ${DISPATCH_TAB === "waiting" ? "active" : ""}" onclick="renderDispatch('waiting')">Chờ bố trí xe (${waiting.length})</button>
      <button class="tab-link ${DISPATCH_TAB === "orders" ? "active" : ""}" onclick="renderDispatch('orders')">Lệnh đã ban hành (${orders.length})</button>
    </div>
    ${tableHtml}
  `;
}

async function openDispatchModal(p) {
  const avail = await api(`/api/dispatch/available?tg_di=${encodeURIComponent(p.tg_di_du_kien)}&tg_ve=${encodeURIComponent(p.tg_ve_du_kien)}&min_seats=${p.so_cho}`);
  let rows = "";
  for (let i = 0; i < p.so_xe; i++) {
    const vOpts = avail.vehicles.map(v => `<option value="${v.ma_xe}" ${v.recommended ? "selected" : ""}>${esc(v.bien_kiem_soat)} · ${esc(v.loai_xe)} ${v.conflict ? `(Đang kẹt Lệnh #${v.conflict.ma_lenh})` : v.recommended ? "(Phù hợp)" : ""}</option>`).join("");
    const dOpts = avail.drivers.map(d => `<option value="${d.ma_lai_xe}" ${d.recommended ? "selected" : ""}>${esc(d.ho_ten)} · Hạng ${esc(d.hang_gplx)} ${d.conflict ? `(Đang kẹt Lệnh #${d.conflict.ma_lenh})` : "(Sẵn sàng)"}</option>`).join("");
    rows += `<div class="form-2col" style="margin-bottom:12px">
      <div class="field"><label>Phương tiện #${i + 1}</label><select class="asg-xe">${vOpts}</select></div>
      <div class="field"><label>Lái xe #${i + 1}</label><select class="asg-lx">${dOpts}</select></div>
    </div>`;
  }
  showModal(`Bố trí phương tiện · Phiếu #${p.ma_phieu}`, `
    <div class="notice">${IC.clock}<span>Khung giờ khóa trùng lịch: <b>${fmtDate(avail.lock_start)} → ${fmtDate(avail.lock_end)}</b></span></div>
    ${rows}
    <div class="field"><label>Ý kiến điều động</label><input id="assign-note" placeholder="Ví dụ: Kiểm tra kỹ phương tiện trước giờ xuất phát" /></div>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px">
      <button class="btn btn-outline" onclick="hideModal()">Hủy</button>
      <button class="btn btn-primary" onclick="submitAssign(${p.ma_phieu})">Ban hành Lệnh điều xe</button>
    </div>
  `);
}

async function submitAssign(pid) {
  const xes = [...document.querySelectorAll(".asg-xe")].map(e => Number(e.value));
  const lxs = [...document.querySelectorAll(".asg-lx")].map(e => Number(e.value));
  try {
    const r = await api(`/api/proposals/${pid}/assign`, {
      method: "POST",
      body: JSON.stringify({ assignments: xes.map((v, i) => ({ ma_xe: v, ma_lai_xe: lxs[i] })), y_kien: document.getElementById("assign-note").value }),
    });
    hideModal();
    toast(r.message);
    updateMenuBadges();
    renderDispatch("orders");
  } catch (err) { toast(err.message, "err"); }
}

function askCancelOrder(oid) {
  confirmModal(`Hủy Lệnh điều xe #${oid}`, `Hủy lệnh này và mở khóa lại lịch cho xe và lái xe?`, async () => {
    try {
      const r = await api(`/api/orders/${oid}/cancel`, { method: "POST", body: JSON.stringify({ ly_do: "Hủy điều động, nhả lịch" }) });
      toast(r.message);
      renderDispatch("orders");
    } catch (err) { toast(err.message, "err"); }
  });
}

// ================= 6. GIÁM SÁT HÀNH TRÌNH GPS =================
const SIM_ROUTE = [
  [20.9802, 105.7959, 28], [20.9860, 105.8060, 44], [20.9970, 105.8190, 52],
  [21.0130, 105.8410, 48], [21.0320, 105.8710, 58], [21.0560, 105.9060, 62],
  [21.0890, 105.9510, 63], [21.1220, 106.0010, 50], [21.1489, 106.0385, 0],
];

function logGps(msg) {
  const el = document.getElementById("sim-log");
  if (el) el.innerHTML = `${new Date().toLocaleTimeString("vi-VN")} · ${esc(msg)}<br>` + el.innerHTML;
}

async function renderGps() {
  setHeader("Giám sát hành trình", `<button class="btn btn-outline" onclick="refreshGpsMap()">Làm mới vị trí</button>`);
  const c = document.getElementById("content");
  c.innerHTML = `
    <div id="gps-banner" class="notice">${IC.shield}<span>Đang kiểm tra các chuyến công vụ được cấp phép...</span></div>
    <div class="gps-grid">
      <div><div id="gps-map"></div></div>
      <div class="card-box" style="margin-bottom:0">
        <div class="card-box-title"><span>Mô phỏng hộp định vị trên xe</span></div>
        <div class="sim-btns">
          <button class="btn btn-primary" onclick="simStepRoute()">${IC.map}<span>Gửi tọa độ mới trên tuyến công tác</span></button>
          <button class="btn btn-outline" onclick="simOfflineLoss()">${IC.clock}<span>Đi vào vùng mất sóng 4G (lưu bộ đệm)</span></button>
          <button class="btn btn-outline" onclick="simReplayBuffer()">${IC.dl}<span>Có sóng lại → gửi bù (<span id="buf-cnt">${OFFLINE_BUFFER.length}</span> điểm)</span></button>
          <button class="btn btn-outline" onclick="simAccStop()">${IC.car}<span>Tắt máy chờ đoàn (ACC = 0, giữ chuyến)</span></button>
          <button class="btn btn-outline" onclick="simOffDuty()">${IC.shield}<span>Kiểm tra ẩn xe ngoài giờ công vụ</span></button>
        </div>
        <div id="active-gps-cards" style="margin-bottom:10px"></div>
        <div id="sim-log" class="sim-console">Thiết bị IOT-T07-002 đang kết nối...</div>
      </div>
    </div>
  `;
  if (typeof L !== "undefined") {
    MAP_INSTANCE = L.map("gps-map").setView([21.06, 105.91], 11);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "&copy; OpenStreetMap", maxZoom: 18 }).addTo(MAP_INSTANCE);
  }
  await refreshGpsMap();
  GPS_TIMER = setInterval(() => { if (CURRENT_PAGE === "gps") refreshGpsMap(); }, 6000);
}

async function refreshGpsMap() {
  try {
    const data = await api("/api/gps/active");
    const b = document.getElementById("gps-banner");
    if (b) b.innerHTML = `${IC.shield}<span>Chỉ hiển thị <b>${data.active.length}</b> xe đang có Lệnh điều xe hiệu lực. Đã tự động ẩn <b>${data.hidden_off_duty_count}</b> xe ngoài giờ công vụ.</span>`;
    const cards = document.getElementById("active-gps-cards");
    if (cards) {
      cards.innerHTML = data.active.map(o => `
        <div class="kv-line">
          <span><b>${esc(o.bien_kiem_soat)}</b> · ${esc(o.lai_xe_ten)}</span>
          <strong>${Number(o.tong_km_gps || 0).toFixed(1)} km (${o.points.length} điểm)</strong>
        </div>`).join("");
    }
    if (MAP_INSTANCE && typeof L !== "undefined") {
      MAP_LAYERS.forEach(l => MAP_INSTANCE.removeLayer(l));
      MAP_LAYERS = [];
      const bounds = [];
      data.active.forEach(o => {
        if (!o.points.length) return;
        const pts = o.points.map(p => [p.vi_do, p.kinh_do]);
        pts.forEach(ll => bounds.push(ll));
        MAP_LAYERS.push(L.polyline(pts, { color: "#335c42", weight: 4 }).addTo(MAP_INSTANCE));
        const last = o.latest;
        MAP_LAYERS.push(L.circleMarker([last.vi_do, last.kinh_do], { radius: 8, color: "#1e432d", fillColor: "#335c42", fillOpacity: 1, weight: 2 })
          .bindPopup(`<b>${esc(o.bien_kiem_soat)}</b> · Lệnh #${o.ma_lenh}<br>Lái xe: ${esc(o.lai_xe_ten)}<br>Vận tốc: ${last.van_toc} km/h · Tổng: ${Number(o.tong_km_gps).toFixed(1)} km`)
          .addTo(MAP_INSTANCE));
      });
      if (bounds.length && !MAP_INSTANCE._fitted) {
        MAP_INSTANCE.fitBounds(bounds, { padding: [30, 30] });
        MAP_INSTANCE._fitted = true;
      }
    }
  } catch (e) { logGps(e.message); }
}

async function postGps(pkt) {
  const r = await fetch("/api/iot/gps", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(pkt) });
  return r.json();
}
async function simStepRoute() {
  const [lat, lon, spd] = SIM_ROUTE[SIM_IDX++ % SIM_ROUTE.length];
  const r = await postGps({ ma_thiet_bi: "IOT-T07-002", vi_do: lat, kinh_do: lon, van_toc: spd, khoa_dien_acc: 1, phanh_gap: 0 });
  logGps(`80A-072.56 · ${spd} km/h → Tổng ${r.tong_km_gps ?? 0} km`);
  refreshGpsMap();
}
function simOfflineLoss() {
  const [lat, lon, spd] = SIM_ROUTE[SIM_IDX++ % SIM_ROUTE.length];
  OFFLINE_BUFFER.push({ ma_thiet_bi: "IOT-T07-002", vi_do: lat, kinh_do: lon, van_toc: spd, khoa_dien_acc: 1, phanh_gap: 0, thoi_gian_utc: new Date().toISOString().replace("T", " ").slice(0, 23) });
  document.getElementById("buf-cnt").textContent = OFFLINE_BUFFER.length;
  logGps(`Mất 4G → đã cất tạm vào Flash (${OFFLINE_BUFFER.length} điểm)`);
}
async function simReplayBuffer() {
  if (!OFFLINE_BUFFER.length) { toast("Chưa có điểm nào trong bộ nhớ đệm", "warn"); return; }
  const n = OFFLINE_BUFFER.length;
  for (const p of OFFLINE_BUFFER) await postGps(p);
  OFFLINE_BUFFER = [];
  document.getElementById("buf-cnt").textContent = "0";
  logGps(`Đã đồng bộ bù ${n}/${n} điểm lên máy chủ`);
  toast(`Đã gửi bù ${n} điểm tọa độ`);
  refreshGpsMap();
}
async function simAccStop() {
  const [lat, lon] = SIM_ROUTE[Math.max(0, (SIM_IDX - 1) % SIM_ROUTE.length)];
  await postGps({ ma_thiet_bi: "IOT-T07-002", vi_do: lat, kinh_do: lon, van_toc: 0, khoa_dien_acc: 0, phanh_gap: 0 });
  logGps(`Tắt máy chờ đoàn (ACC=0) → giữ nguyên Lệnh #2`);
  refreshGpsMap();
}
async function simOffDuty() {
  const r = await postGps({ ma_thiet_bi: "IOT-T07-001", vi_do: 21.1495, kinh_do: 106.039, van_toc: 18, khoa_dien_acc: 1, phanh_gap: 0 });
  logGps(`Xe 80A-071.23 (ngoài giờ) → ${r.status_note}`);
  toast("Xe ngoài giờ công vụ đã được ẩn khỏi bản đồ");
}

// ================= 7. XĂNG & BẢO DƯỠNG =================
async function renderFuelMaint(tab) {
  if (tab) FUEL_TAB = tab;
  setHeader("Xăng & Bảo dưỡng");
  const c = document.getElementById("content");
  const [fuel, maint, vehicles] = await Promise.all([api("/api/fuel"), api("/api/maintenance"), api("/api/vehicles")]);
  const today = new Date().toISOString().slice(0, 10);

  let body = "";
  if (FUEL_TAB === "list") {
    body = `
      <div class="card-box">
        <div class="card-box-title"><span>+ Ghi phiếu cấp nhiên liệu</span></div>
        <form class="form-3col" onsubmit="submitFuelInline(event)">
          <div class="field"><label>Phương tiện</label><select id="af-xe">${vehicles.map(v => `<option value="${v.ma_xe}">${esc(v.bien_kiem_soat)} · ${esc(v.loai_xe)}</option>`).join("")}</select></div>
          <div class="field"><label>Ngày đổ</label><input id="af-ngay" type="date" value="${today}" required /></div>
          <div class="field"><label>Mã lệnh đối soát (nếu có)</label><input id="af-lenh" type="number" placeholder="Ví dụ: 2" /></div>
          <div class="field"><label>Số lít thực đổ *</label><input id="af-lit" type="number" step="0.1" min="0.5" value="12" required /></div>
          <div class="field"><label>Đơn giá (đ/lít)</label><input id="af-gia" type="number" value="21200" required /></div>
          <div style="display:flex;align-items:flex-end;justify-content:flex-end"><button type="submit" class="btn btn-primary">Lưu phiếu xăng</button></div>
        </form>
      </div>
      <div class="clean-table-wrap">
        <table class="clean-table">
          <thead><tr><th>Ngày đổ</th><th>Phương tiện</th><th class="num">Số lít</th><th class="num">Thành tiền</th><th>Đối soát định mức</th><th>Ghi chú</th></tr></thead>
          <tbody>
            ${fuel.map(f => `
              <tr class="${f.chenh_lech_dinh_muc > 15 ? "warn-row" : ""}">
                <td>${fmtDate(f.ngay_do)}</td>
                <td><b>${esc(f.bien_kiem_soat)}</b><span class="sub-line">${esc(f.loai_xe)}</span></td>
                <td class="num">${f.so_lit} lít</td>
                <td class="num">${money(f.thanh_tien)}</td>
                <td>${f.chenh_lech_dinh_muc > 15 ? `<span class="status-tag s-red">${IC.warn}<span>Vượt +${f.chenh_lech_dinh_muc}%</span></span>` : `<span class="status-tag s-green">${IC.check}<span>+${f.chenh_lech_dinh_muc}% (Bình thường)</span></span>`}</td>
                <td>${esc(f.ghi_chu)}</td>
              </tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  } else {
    body = `
      <div class="card-box">
        <div class="card-box-title"><span>+ Ghi lịch sử bảo dưỡng / đăng kiểm</span></div>
        <form class="form-3col" onsubmit="submitMaintInline(event)">
          <div class="field"><label>Phương tiện</label><select id="am-xe">${vehicles.map(v => `<option value="${v.ma_xe}">${esc(v.bien_kiem_soat)} · ${esc(v.loai_xe)}</option>`).join("")}</select></div>
          <div class="field"><label>Ngày thực hiện</label><input id="am-ngay" type="date" value="${today}" required /></div>
          <div class="field"><label>Hạn bảo dưỡng lần tới</label><input id="am-han" type="date" /></div>
          <div class="field" style="grid-column:1 / 3"><label>Nội dung công việc *</label><input id="am-nd" required placeholder="Thay dầu máy, kiểm tra hệ thống phanh..." /></div>
          <div style="display:flex;gap:8px;align-items:flex-end">
            <div class="field" style="flex:1"><label>Chi phí (đ)</label><input id="am-gia" type="number" value="1500000" /></div>
            <button type="submit" class="btn btn-primary" style="height:40px">Lưu</button>
          </div>
        </form>
      </div>
      <div class="clean-table-wrap">
        <table class="clean-table">
          <thead><tr><th>Ngày thực hiện</th><th>Phương tiện</th><th>Nội dung bảo dưỡng</th><th class="num">Chi phí</th><th>Hạn kế tiếp</th><th>Trạng thái</th></tr></thead>
          <tbody>
            ${maint.map(m => `
              <tr>
                <td>${fmtDate(m.ngay_lam)}</td>
                <td><b>${esc(m.bien_kiem_soat)}</b></td>
                <td>${esc(m.noi_dung)}</td>
                <td class="num">${money(m.chi_phi)}</td>
                <td>${fmtDate(m.han_lan_toi)}</td>
                <td>${statusTag(m.trang_thai)}</td>
              </tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  }

  c.innerHTML = `
    <div class="tab-bar">
      <button class="tab-link ${FUEL_TAB === "list" ? "active" : ""}" onclick="renderFuelMaint('list')">Cấp nhiên liệu</button>
      <button class="tab-link ${FUEL_TAB === "maint" ? "active" : ""}" onclick="renderFuelMaint('maint')">Bảo dưỡng &amp; Đăng kiểm</button>
    </div>
    ${body}
  `;
}

async function submitFuelInline(e) {
  e.preventDefault();
  try {
    const l = document.getElementById("af-lenh").value;
    const r = await api("/api/fuel", {
      method: "POST",
      body: JSON.stringify({
        ma_xe: Number(document.getElementById("af-xe").value),
        ma_lenh: l ? Number(l) : null,
        ngay_do: document.getElementById("af-ngay").value,
        so_lit: Number(document.getElementById("af-lit").value),
        don_gia: Number(document.getElementById("af-gia").value),
        ghi_chu: "Cập nhật tại Phòng 7",
      }),
    });
    toast(r.alert ? `Cảnh báo: vượt định mức +${r.chenh_lech_dinh_muc}%` : "Đã lưu phiếu nhiên liệu", r.alert ? "warn" : "ok");
    renderFuelMaint("list");
  } catch (err) { toast(err.message, "err"); }
}

async function submitMaintInline(e) {
  e.preventDefault();
  try {
    await api("/api/maintenance", {
      method: "POST",
      body: JSON.stringify({
        ma_xe: Number(document.getElementById("am-xe").value),
        ngay_lam: document.getElementById("am-ngay").value,
        noi_dung: document.getElementById("am-nd").value,
        chi_phi: Number(document.getElementById("am-gia").value || 0),
        han_lan_toi: document.getElementById("am-han").value || null,
      }),
    });
    toast("Đã lưu lịch sử bảo dưỡng");
    renderFuelMaint("maint");
  } catch (err) { toast(err.message, "err"); }
}

// ================= 8. XUẤT BÁO CÁO (Giống hệt ảnh mẫu số 1 & 12) =================
const REPORTS = [
  { id: "vehicles", label: "Tổng hợp sử dụng phương tiện toàn học viện", icon: IC.bars, file: "TongHop_ToanHocVien_HK1_2026.csv" },
  { id: "units", label: "Tổng hợp điều phối xe theo từng đơn vị", icon: IC.users, file: "TongHop_TheoDonVi_HK1_2026.csv" },
  { id: "fuel", label: "Đối soát nhiên liệu và các trường hợp vượt định mức", icon: IC.warn, file: "DoiSoat_NhienLieu_HK1_2026.csv" },
  { id: "maintenance", label: "Theo dõi bảo dưỡng định kỳ và hạn đăng kiểm", icon: IC.car, file: "BaoDuong_DangKiem_2026.csv" },
  { id: "gps", label: "Tình hình trình ký và lộ trình GPS (HN, V1, V2, V3)", icon: IC.sig, file: "HanhTrinh_TrinhKy_HK1_2026.csv" },
];

async function renderReports() {
  setHeader(USER.role_code === "ban_giam_doc" ? "Báo cáo" : "Xuất báo cáo");
  const c = document.getElementById("content");
  const recent = getRecentExports();

  c.innerHTML = `
    <div style="font-size:13px;color:var(--muted);margin-bottom:10px">Chọn loại báo cáo</div>
    <div class="report-cards">
      ${REPORTS.map(r => `
        <button type="button" class="rpt-card ${SELECTED_REPORT === r.id ? "active" : ""}" onclick="SELECTED_REPORT='${r.id}'; renderReports()">
          ${r.icon}<span>${esc(r.label)}</span>
        </button>`).join("")}
    </div>

    <div class="export-controls">
      <div class="field">
        <label>Phạm vi</label>
        <select><option>HK1 · 2026-2027 · Tất cả các đơn vị</option><option>Năm học 2026-2027 · Toàn học viện</option></select>
      </div>
      <div class="field">
        <label>Định dạng</label>
        <select id="exp-fmt"><option value="csv">Excel (.csv)</option><option value="docx">Lệnh điều xe mẫu (.docx)</option></select>
      </div>
      <button class="btn btn-primary" onclick="doExportReport()">${IC.dl}<span>Xuất</span></button>
    </div>

    <div style="font-size:13px;color:var(--muted);margin-bottom:6px">Đã xuất gần đây</div>
    <div>
      ${recent.map(r => `
        <div class="recent-item">
          <div class="recent-meta">
            <span class="recent-date">${esc(r.time)}</span>
            <span>${esc(r.name)}</span>
          </div>
          <button class="btn btn-icon-plain" title="Tải xuống" onclick="redownloadRecent('${esc(r.type)}', '${esc(r.name)}')">${IC.dl}</button>
        </div>`).join("")}
    </div>
  `;
}

async function doExportReport() {
  const fmt = document.getElementById("exp-fmt").value;
  if (fmt === "docx") {
    const name = "Lenh_dieu_xe_002_T07.docx";
    await downloadAuthFile("/api/orders/2/docx", name);
    saveRecentExport(name, "docx");
  } else {
    const r = REPORTS.find(x => x.id === SELECTED_REPORT) || REPORTS[0];
    await downloadAuthFile(`/api/reports/export-csv?report_type=${r.id}`, r.file);
    saveRecentExport(r.file, r.id);
  }
  renderReports();
}
async function redownloadRecent(type, name) {
  if (type === "docx" || name.endsWith(".docx")) await downloadAuthFile("/api/orders/2/docx", name);
  else await downloadAuthFile(`/api/reports/export-csv?report_type=${encodeURIComponent(type)}`, name);
}

// ================= 9. CÀI ĐẶT KHÁC (Giống hệt ảnh mẫu số 4, 7, 8, 9) =================
async function renderSettings(tab) {
  if (tab) SETTINGS_TAB = tab;
  setHeader("Cài đặt khác");
  const c = document.getElementById("content");
  const isAdmin = USER.role_code === "admin";
  const tabs = isAdmin
    ? [
        { id: "rules", label: "Quy chế" },
        { id: "units", label: "Đơn vị" },
        { id: "users", label: "Tài khoản" },
        { id: "audit", label: "Nhật ký" },
      ]
    : [
        { id: "rules", label: "Quy chế" },
        { id: "vehicles", label: "Phương tiện" },
        { id: "drivers", label: "Lái xe" },
        { id: "units", label: "Đơn vị" },
        { id: "users", label: "Tài khoản" },
      ];
  if (!tabs.some(t => t.id === SETTINGS_TAB)) SETTINGS_TAB = tabs[0].id;

  let body = "";
  if (SETTINGS_TAB === "rules") {
    const rules = await api("/api/rules");
    const vehicles = await api("/api/vehicles");
    body = `
      <div class="card-box">
        <div class="card-box-title"><span>Tham số điều phối và cảnh báo</span></div>
        <div class="rule-line"><span>Khoảng đệm khóa chống trùng lịch xe</span><div class="rule-right"><input id="rl-buf" type="number" value="${rules.buffer_minutes}" /><span class="rule-unit">phút</span></div></div>
        <div class="rule-line"><span>Ngưỡng cảnh báo vượt định mức nhiên liệu</span><div class="rule-right"><input id="rl-fuel" type="number" value="${rules.fuel_alert_pct}" /><span class="rule-unit">% định mức</span></div></div>
        <div class="rule-line"><span>Chu kỳ gửi tọa độ GPS khi xe chạy</span><div class="rule-right"><input id="rl-gps" type="number" value="${rules.gps_fast_sec}" /><span class="rule-unit">giây</span></div></div>
        <div class="rule-line"><span>Thời gian tự chốt chuyến khi về bãi tắt máy</span><div class="rule-right"><input id="rl-fin" type="number" value="${rules.auto_finish_min}" /><span class="rule-unit">phút</span></div></div>
      </div>
      <div class="clean-table-wrap">
        <table class="clean-table">
          <thead><tr><th>Loại phương tiện</th><th>Nhiên liệu</th><th class="num">Định mức chuẩn</th></tr></thead>
          <tbody>
            ${vehicles.map(v => `<tr><td>${esc(v.loai_xe)} (${esc(v.bien_kiem_soat)})</td><td>${esc(v.loai_nhien_lieu)}</td><td class="num">${String(v.dinh_muc).replace(".", ",")} lít / 100 km</td></tr>`).join("")}
          </tbody>
        </table>
      </div>
      <div style="display:flex;justify-content:flex-end;margin-top:18px">
        <button class="btn btn-primary" onclick="saveRules()">Lưu quy chế</button>
      </div>`;
  } else if (SETTINGS_TAB === "vehicles") {
    const vehicles = await api("/api/vehicles");
    body = `
      <div style="display:flex;justify-content:flex-end;margin-bottom:12px">
        <button class="btn btn-outline" onclick="openVehicleModal()">${IC.plus}<span>Thêm phương tiện</span></button>
      </div>
      <div class="clean-table-wrap">
        <table class="clean-table">
          <thead><tr><th>Biển kiểm soát</th><th>Loại phương tiện</th><th>Nhiên liệu</th><th>Mã hộp GPS</th><th>Hạn đăng kiểm</th><th>Trạng thái</th></tr></thead>
          <tbody>
            ${vehicles.map(v => `<tr><td><b>${esc(v.bien_kiem_soat)}</b></td><td>${esc(v.loai_xe)}</td><td>${esc(v.loai_nhien_lieu)} · ${v.dinh_muc}L</td><td class="mono">${esc(v.ma_thiet_bi_iot || "—")}</td><td>${fmtDate(v.han_dang_kiem)}</td><td>${statusTag(v.trang_thai)}</td></tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  } else if (SETTINGS_TAB === "drivers") {
    const drivers = await api("/api/drivers");
    body = `
      <div style="display:flex;justify-content:flex-end;margin-bottom:12px">
        <button class="btn btn-outline" onclick="openDriverModal()">${IC.plus}<span>Thêm lái xe</span></button>
      </div>
      <div class="clean-table-wrap">
        <table class="clean-table">
          <thead><tr><th>Họ tên</th><th>Số điện thoại</th><th>Hạng GPLX</th><th>Hạn GPLX</th><th>Trạng thái</th></tr></thead>
          <tbody>
            ${drivers.map(d => `<tr><td>${esc(d.ho_ten)}</td><td>${esc(d.so_dien_thoai)}</td><td>Hạng ${esc(d.hang_gplx)}</td><td>${fmtDate(d.han_gplx)}</td><td>${statusTag(d.trang_thai)}</td></tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  } else if (SETTINGS_TAB === "units") {
    const units = await api("/api/units");
    body = `
      <div class="clean-table-wrap">
        <table class="clean-table">
          <thead><tr><th>Tên đơn vị</th><th>Điện thoại</th><th>Phạm vi phụ trách</th></tr></thead>
          <tbody>
            ${units.map(u => `<tr><td>${esc(u.ten_don_vi)}</td><td>${esc(u.so_dien_thoai || "—")}</td><td>${esc(u.ghi_chu || "—")}</td></tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  } else if (SETTINGS_TAB === "users") {
    const users = await api("/api/admin/users");
    body = `
      <div style="display:flex;justify-content:flex-end;margin-bottom:12px">
        <button class="btn btn-outline" onclick="openUserModal()">${IC.plus}<span>Thêm tài khoản</span></button>
      </div>
      <div class="clean-table-wrap">
        <table class="clean-table">
          <thead><tr><th>Họ tên</th><th>Tài khoản</th><th>Vai trò</th><th>Đơn vị phụ trách</th></tr></thead>
          <tbody>
            ${users.map(u => `<tr><td>${esc(u.cap_bac ? u.cap_bac + " " : "")}${esc(u.ho_ten)}</td><td>${esc(u.ten_dang_nhap)}</td><td>${esc(u.ten_vai_tro)}</td><td>${esc(u.ten_don_vi)}</td></tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  } else if (SETTINGS_TAB === "audit") {
    const logs = await api("/api/admin/audit");
    body = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;gap:12px;flex-wrap:wrap">
        <span id="sha-msg" style="font-size:13px;color:var(--muted)">Nhật ký được niêm phong nối tiếp bằng mã băm SHA-256 chống sửa xóa.</span>
        <button class="btn btn-primary btn-sm" onclick="checkAuditChain()">${IC.shield}<span>Kiểm tra chuỗi SHA-256</span></button>
      </div>
      <div class="clean-table-wrap">
        <table class="clean-table">
          <thead><tr><th>Thời gian</th><th>Người thao tác</th><th>Hành động</th><th>Đối tượng</th><th>Mã băm chuỗi</th></tr></thead>
          <tbody>
            ${logs.map(l => `<tr><td>${fmtShortDate(l.thoi_gian)}</td><td>${esc(l.ho_ten || "Hệ thống")}</td><td>${esc(l.thao_tac)}</td><td>${esc(l.doi_tuong)}</td><td class="mono" title="${esc(l.ma_bam_chuoi)}">${esc(l.ma_bam_chuoi.slice(0, 16))}…</td></tr>`).join("")}
          </tbody>
        </table>
      </div>`;
  }

  c.innerHTML = `
    <div class="tab-bar">
      ${tabs.map(t => `<button class="tab-link ${SETTINGS_TAB === t.id ? "active" : ""}" onclick="renderSettings('${t.id}')">${esc(t.label)}</button>`).join("")}
    </div>
    ${body}
  `;
}

async function saveRules() {
  try {
    const r = await api("/api/rules", {
      method: "PUT",
      body: JSON.stringify({
        buffer_minutes: Number(document.getElementById("rl-buf").value),
        fuel_alert_pct: Number(document.getElementById("rl-fuel").value),
        gps_fast_sec: Number(document.getElementById("rl-gps").value),
        auto_finish_min: Number(document.getElementById("rl-fin").value),
      }),
    });
    toast(r.message);
  } catch (e) { toast(e.message, "err"); }
}

function openVehicleModal() {
  showModal("Thêm phương tiện", `
    <form class="form-2col" onsubmit="submitVehicleModal(event)">
      <div class="field"><label>Biển kiểm soát *</label><input id="mv-bks" required placeholder="80A-079.68" /></div>
      <div class="field"><label>Loại phương tiện *</label><input id="mv-loai" required placeholder="Toyota Innova 7 chỗ" /></div>
      <div class="field"><label>Số chỗ ngồi</label><input id="mv-cho" type="number" value="7" required /></div>
      <div class="field"><label>Nhiên liệu</label><select id="mv-nl"><option>Dầu Diesel</option><option>Xăng RON 95</option></select></div>
      <div class="field"><label>Định mức (L/100km)</label><input id="mv-dm" type="number" step="0.1" value="8.5" required /></div>
      <div class="field"><label>Hạn đăng kiểm</label><input id="mv-dk" type="date" /></div>
      <div class="field span-all"><label>Mã hộp định vị GPS</label><input id="mv-iot" placeholder="IOT-T07-005" /></div>
      <div class="span-all" style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px">
        <button type="button" class="btn btn-outline" onclick="hideModal()">Hủy</button>
        <button type="submit" class="btn btn-primary">Lưu phương tiện</button>
      </div>
    </form>
  `);
}
async function submitVehicleModal(e) {
  e.preventDefault();
  try {
    await api("/api/vehicles", {
      method: "POST",
      body: JSON.stringify({
        bien_kiem_soat: document.getElementById("mv-bks").value,
        loai_xe: document.getElementById("mv-loai").value,
        so_cho: Number(document.getElementById("mv-cho").value),
        loai_nhien_lieu: document.getElementById("mv-nl").value,
        dinh_muc: Number(document.getElementById("mv-dm").value),
        han_dang_kiem: document.getElementById("mv-dk").value || null,
        ma_thiet_bi_iot: document.getElementById("mv-iot").value || null,
      }),
    });
    hideModal(); toast("Đã thêm phương tiện"); renderSettings("vehicles");
  } catch (err) { toast(err.message, "err"); }
}

function openDriverModal() {
  showModal("Thêm lái xe", `
    <form class="form-2col" onsubmit="submitDriverModal(event)">
      <div class="field"><label>Họ và tên *</label><input id="md-ten" required placeholder="Nguyễn Hữu Thắng" /></div>
      <div class="field"><label>Số điện thoại *</label><input id="md-sdt" required placeholder="0912888999" /></div>
      <div class="field"><label>Hạng GPLX</label><select id="md-hang"><option>B2</option><option>C</option><option selected>D</option><option>E</option></select></div>
      <div class="field"><label>Hạn GPLX</label><input id="md-han" type="date" /></div>
      <div class="span-all" style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px">
        <button type="button" class="btn btn-outline" onclick="hideModal()">Hủy</button>
        <button type="submit" class="btn btn-primary">Lưu lái xe</button>
      </div>
    </form>
  `);
}
async function submitDriverModal(e) {
  e.preventDefault();
  try {
    await api("/api/drivers", {
      method: "POST",
      body: JSON.stringify({
        ho_ten: document.getElementById("md-ten").value,
        so_dien_thoai: document.getElementById("md-sdt").value,
        hang_gplx: document.getElementById("md-hang").value,
        han_gplx: document.getElementById("md-han").value || null,
      }),
    });
    hideModal(); toast("Đã thêm lái xe"); renderSettings("drivers");
  } catch (err) { toast(err.message, "err"); }
}

async function openUserModal() {
  const units = await api("/api/units");
  showModal("Thêm tài khoản", `
    <form class="form-2col" onsubmit="submitUserModal(event)">
      <div class="field"><label>Họ và tên *</label><input id="mu-ten" required placeholder="Lê Minh Tuấn" /></div>
      <div class="field"><label>Cấp bậc</label><input id="mu-cb" placeholder="Thiếu tá" /></div>
      <div class="field"><label>Tài khoản đăng nhập *</label><input id="mu-user" required placeholder="lmtuan" /></div>
      <div class="field"><label>Mật khẩu khởi tạo</label><input id="mu-pw" value="123456" required /></div>
      <div class="field"><label>Đơn vị</label><select id="mu-dv">${units.map(u => `<option value="${u.ma_don_vi}">${esc(u.ten_don_vi)}</option>`).join("")}</select></div>
      <div class="field"><label>Vai trò</label>
        <select id="mu-vt">
          <option value="nguoi_de_nghi">Người đề nghị</option>
          <option value="ld_don_vi">Lãnh đạo đơn vị</option>
          <option value="phong_7">Phòng 7 / Đội xe</option>
          <option value="ban_giam_doc">Ban Giám đốc</option>
          <option value="lai_xe">Lái xe</option>
          <option value="admin">Quản trị hệ thống</option>
        </select>
      </div>
      <div class="span-all" style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px">
        <button type="button" class="btn btn-outline" onclick="hideModal()">Hủy</button>
        <button type="submit" class="btn btn-primary">Tạo tài khoản</button>
      </div>
    </form>
  `);
}
async function submitUserModal(e) {
  e.preventDefault();
  try {
    const r = await api("/api/admin/users", {
      method: "POST",
      body: JSON.stringify({
        ho_ten: document.getElementById("mu-ten").value,
        cap_bac: document.getElementById("mu-cb").value,
        ten_dang_nhap: document.getElementById("mu-user").value,
        mat_khau: document.getElementById("mu-pw").value,
        ma_don_vi: Number(document.getElementById("mu-dv").value),
        role_code: document.getElementById("mu-vt").value,
      }),
    });
    hideModal(); toast(r.message); renderSettings("users");
  } catch (err) { toast(err.message, "err"); }
}

async function checkAuditChain() {
  try {
    const r = await api("/api/admin/audit/verify");
    document.getElementById("sha-msg").innerHTML = r.valid ? statusTag("hoan_thanh", r.message) : statusTag("bi_tu_choi", r.message);
    toast(r.message, r.valid ? "ok" : "err");
  } catch (e) { toast(e.message, "err"); }
}

// ================= 10. GIAO DIỆN LÁI XE (Sạch, đồng bộ 2 cột chuẩn T07) =================
async function renderDriverOrders() {
  setHeader("Lệnh điều xe của tôi");
  const c = document.getElementById("content");
  const orders = (await api("/api/orders")).filter(o => ["da_ban_hanh", "dang_thuc_hien"].includes(o.trang_thai));
  if (!orders.length) {
    c.innerHTML = `<div class="card-box" style="color:var(--muted)">Hiện đồng chí không có chuyến đi nào đang chờ hoặc đang thực hiện.</div>`;
    return;
  }
  c.innerHTML = orders.map(o => `
    <div class="split-2">
      <div class="card-box" style="margin-bottom:0">
        <div class="card-box-title"><span>Lệnh điều xe #${o.ma_lenh} · ${esc(o.bien_kiem_soat)}</span>${statusTag(o.trang_thai)}</div>
        <div class="kv-line"><span>Phương tiện</span><strong>${esc(o.loai_xe)} (${esc(o.bien_kiem_soat)})</strong></div>
        <div class="kv-line"><span>Đơn vị sử dụng</span><strong>${esc(o.ten_don_vi)}</strong></div>
        <div class="kv-line"><span>Nội dung công tác</span><strong>${esc(o.noi_dung_cong_tac)}</strong></div>
        <div class="kv-line"><span>Lộ trình</span><strong>${esc(o.lo_trinh_di)}</strong></div>
        <div class="kv-line"><span>Chế độ vận hành</span><strong>${o.loai_hanh_trinh === "ky_thuat" ? "Tác nghiệp kỹ thuật (Rửa xe / Bảo dưỡng)" : "Công vụ"}</strong></div>
        <div class="kv-line"><span>Quãng đường GPS ghi nhận</span><strong>${Number(o.tong_km_gps || 0).toFixed(1)} km</strong></div>
      </div>

      <div class="card-box" style="margin-bottom:0">
        <div class="card-box-title"><span>Cập nhật hành trình</span></div>
        ${o.trang_thai === "da_ban_hanh" ? `
          <div class="field"><label>Số công-tơ-mét (ODO) lúc xuất phát</label><input id="ododau-${o.ma_lenh}" type="number" value="${o.so_km_hien_tai}" /></div>
          <div style="margin-top:16px"><button class="btn btn-primary btn-full" onclick="drvStart(${o.ma_lenh})">Bắt đầu chuyến công tác (Mở GPS)</button></div>
        ` : `
          <div class="form-2col">
            <div class="field"><label>ODO khi về đơn vị *</label><input id="odocuoi-${o.ma_lenh}" type="number" value="${Math.round((o.odo_dau || o.so_km_hien_tai) + (o.tong_km_gps || 12))}" /></div>
            <div class="field"><label>Km khu vực HN</label><input id="kmhn-${o.ma_lenh}" type="number" value="${Math.round(o.tong_km_gps || 12)}" /></div>
            <div class="field"><label>Km vùng V1</label><input id="kmv1-${o.ma_lenh}" type="number" value="0" /></div>
            <div class="field"><label>Km vùng V2 / V3</label><input id="kmv2-${o.ma_lenh}" type="number" value="0" /></div>
          </div>
          <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap">
            <button class="btn btn-outline" style="flex:1" onclick="drvTech(${o.ma_lenh}, '${o.loai_hanh_trinh === "ky_thuat" ? "cong_vu" : "ky_thuat"}')">${o.loai_hanh_trinh === "ky_thuat" ? "Chuyển về Công vụ" : "Chế độ đi rửa xe / bảo dưỡng"}</button>
            <button class="btn btn-primary" style="flex:1" onclick="drvFinish(${o.ma_lenh})">Hoàn thành chuyến &amp; Khóa GPS</button>
          </div>
        `}
      </div>
    </div>
  `).join("");
}

async function drvStart(oid) {
  try {
    const r = await api(`/api/orders/${oid}/start`, { method: "POST", body: JSON.stringify({ odo_dau: Number(document.getElementById(`ododau-${oid}`).value) }) });
    toast(r.message); renderDriverOrders();
  } catch (e) { toast(e.message, "err"); }
}
async function drvTech(oid, mode) {
  try {
    const r = await api(`/api/orders/${oid}/tech-mode`, { method: "POST", body: JSON.stringify({ loai_hanh_trinh: mode }) });
    toast(r.message); renderDriverOrders();
  } catch (e) { toast(e.message, "err"); }
}
async function drvFinish(oid) {
  try {
    const r = await api(`/api/orders/${oid}/finish`, {
      method: "POST",
      body: JSON.stringify({
        odo_cuoi: Number(document.getElementById(`odocuoi-${oid}`).value),
        km_hn: Number(document.getElementById(`kmhn-${oid}`).value),
        km_v1: Number(document.getElementById(`kmv1-${oid}`).value),
        km_v2: Number(document.getElementById(`kmv2-${oid}`).value),
        km_v3: 0,
      }),
    });
    toast(r.message); renderDriverOrders();
  } catch (e) { toast(e.message, "err"); }
}

async function renderDriverFuel() {
  setHeader("Phiếu đổ nhiên liệu");
  const vehicles = await api("/api/vehicles");
  document.getElementById("content").innerHTML = `
    <div class="card-box" style="max-width:680px">
      <div class="card-box-title"><span>Gửi thông tin hóa đơn xăng dầu</span></div>
      <form class="form-2col" onsubmit="submitDrvFuel(event)">
        <div class="field"><label>Phương tiện</label><select id="df-xe">${vehicles.map(v => `<option value="${v.ma_xe}">${esc(v.bien_kiem_soat)} · ${esc(v.loai_xe)}</option>`).join("")}</select></div>
        <div class="field"><label>Gắn với Mã lệnh</label><input id="df-lenh" type="number" placeholder="Ví dụ: 2" /></div>
        <div class="field"><label>Số lít thực đổ *</label><input id="df-lit" type="number" step="0.1" value="10" required /></div>
        <div class="field"><label>Đơn giá (đ/lít)</label><input id="df-gia" type="number" value="21200" required /></div>
        <div class="span-all" style="display:flex;justify-content:flex-end;margin-top:6px"><button type="submit" class="btn btn-primary">Lưu phiếu đổ nhiên liệu</button></div>
      </form>
    </div>`;
}
async function submitDrvFuel(e) {
  e.preventDefault();
  try {
    const l = document.getElementById("df-lenh").value;
    const r = await api("/api/fuel", {
      method: "POST",
      body: JSON.stringify({
        ma_xe: Number(document.getElementById("df-xe").value),
        ma_lenh: l ? Number(l) : null,
        ngay_do: new Date().toISOString().slice(0, 10),
        so_lit: Number(document.getElementById("df-lit").value),
        don_gia: Number(document.getElementById("df-gia").value),
        ghi_chu: "Lái xe cập nhật hóa đơn",
      }),
    });
    toast(r.alert ? `Cảnh báo: vượt định mức +${r.chenh_lech_dinh_muc}%` : `Đã lưu phiếu (${money(r.thanh_tien)})`, r.alert ? "warn" : "ok");
  } catch (err) { toast(err.message, "err"); }
}

async function renderDriverHistory() {
  setHeader("Lịch sử chuyến đi");
  const orders = await api("/api/orders");
  document.getElementById("content").innerHTML = `
    <div class="clean-table-wrap">
      <table class="clean-table">
        <thead><tr><th>Số lệnh</th><th>Phương tiện</th><th>Nội dung công tác</th><th class="num">Quãng đường GPS</th><th>Trạng thái</th></tr></thead>
        <tbody>
          ${orders.map(o => `<tr><td>#${o.ma_lenh}</td><td>${esc(o.bien_kiem_soat)}</td><td>${esc(o.noi_dung_cong_tac)}</td><td class="num">${Number(o.tong_km_gps || 0).toFixed(1)} km</td><td>${statusTag(o.trang_thai)}</td></tr>`).join("")}
        </tbody>
      </table>
    </div>`;
}

// ================= LỊCH SỬ DỤNG XE / THỜI KHÓA BIỂU PHƯƠNG TIỆN =================
const DOW_NAMES = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

function addDaysISO(iso, delta) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d + delta);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function fmtDayVN(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function dowLabel(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return DOW_NAMES[new Date(y, m - 1, d).getDay()];
}

function extractDatePart(s) {
  return String(s || "").trim().slice(0, 10);
}

function extractTimePart(s) {
  const m = String(s || "").replace("T", " ").match(/(\d{2}:\d{2})/);
  return m ? m[1] : "00:00";
}

function rangeOnDayLabel(startStr, endStr, dayISO) {
  const sd = extractDatePart(startStr);
  const ed = extractDatePart(endStr);
  const st = sd < dayISO ? "00:00" : extractTimePart(startStr);
  const et = ed > dayISO ? "23:59" : extractTimePart(endStr);
  return `${st}–${et}`;
}

function minutesOnDay(startStr, endStr, dayISO) {
  const [y, m, d] = dayISO.split("-").map(Number);
  const dayStart = new Date(y, m - 1, d, 0, 0, 0).getTime();
  const parseLocal = str => {
    const clean = String(str || "").replace("T", " ").trim();
    const mt = clean.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/);
    if (!mt) return dayStart;
    return new Date(Number(mt[1]), Number(mt[2]) - 1, Number(mt[3]), Number(mt[4]), Number(mt[5])).getTime();
  };
  const sMin = Math.max(0, Math.min(1440, Math.round((parseLocal(startStr) - dayStart) / 60000)));
  const eMin = Math.max(sMin + 20, Math.min(1440, Math.round((parseLocal(endStr) - dayStart) / 60000)));
  return [sMin, eMin];
}

function itemOverlapsDay(startStr, endStr, dayISO) {
  const sd = extractDatePart(startStr);
  const ed = extractDatePart(endStr) || sd;
  return sd <= dayISO && ed >= dayISO;
}

function setScheduleMode(mode) {
  SCHEDULE_STATE.mode = mode;
  renderSchedule();
}

function selectScheduleDay(dayISO) {
  SCHEDULE_STATE.focusDate = dayISO;
  renderSchedule();
}

function pickScheduleDate(val) {
  if (!val) return;
  SCHEDULE_STATE.focusDate = val;
  SCHEDULE_STATE.anchorDate = SCHEDULE_STATE.mode === "week" ? addDaysISO(val, -1) : val;
  renderSchedule();
}

function shiftScheduleRange(step, todayISO) {
  if (step === 0) {
    SCHEDULE_STATE.focusDate = todayISO;
    SCHEDULE_STATE.anchorDate = addDaysISO(todayISO, -1);
  } else if (SCHEDULE_STATE.mode === "week") {
    SCHEDULE_STATE.anchorDate = addDaysISO(SCHEDULE_STATE.anchorDate, step * 7);
    SCHEDULE_STATE.focusDate = addDaysISO(SCHEDULE_STATE.focusDate, step * 7);
  } else {
    SCHEDULE_STATE.focusDate = addDaysISO(SCHEDULE_STATE.focusDate, step);
    SCHEDULE_STATE.anchorDate = addDaysISO(SCHEDULE_STATE.focusDate, -1);
  }
  renderSchedule();
}

function quickBookFromSchedule(dayISO, seats) {
  if (!["nguoi_de_nghi", "ld_don_vi", "phong_7"].includes(USER.role_code)) return;
  PREFILL_PROPOSAL = { date: dayISO, seats: seats || 7 };
  SHOW_CREATE_FORM = true;
  navigate("proposals");
  toast(`Đã chọn ngày ${fmtDayVN(dayISO)} (xe ${seats || 7} chỗ) — mời nhập nội dung công tác`);
}

function openScheduleBooking(maLenh) {
  const b = SCHEDULE_CACHE.bookings.find(x => x.ma_lenh === maLenh);
  if (!b) return;
  const canDocx = ["phong_7", "ban_giam_doc", "ld_don_vi", "nguoi_de_nghi"].includes(USER.role_code);
  const stateLabel = b.trang_thai === "dang_thuc_hien" ? "Đang chạy thực tế" : (b.trang_thai === "hoan_thanh" ? "Đã hoàn tất về đơn vị" : "Đã xếp lịch & cấp Lệnh");
  showModal(`Chi tiết lịch xe · ${b.bien_kiem_soat} (Lệnh #${b.ma_lenh})`, `
    <div class="kv-list">
      <div class="kv-row"><span>Trạng thái chuyến</span><strong>${statusTag(b.trang_thai)} <small style="color:var(--muted);font-weight:400">(${esc(stateLabel)})</small></strong></div>
      <div class="kv-row"><span>Phương tiện</span><strong>${esc(b.bien_kiem_soat)} · ${esc(b.loai_xe)} (${b.so_cho} chỗ)</strong></div>
      <div class="kv-row"><span>Đơn vị mượn xe</span><strong>${esc(b.ten_don_vi)}</strong></div>
      <div class="kv-row"><span>Người mượn xe</span><strong>${esc(b.nguoi_muon_cap_bac ? b.nguoi_muon_cap_bac + " " : "")}${esc(b.nguoi_muon_ten)} ${b.nguoi_muon_sdt ? `· ${esc(b.nguoi_muon_sdt)}` : ""}</strong></div>
      <div class="kv-row"><span>Lái xe phục vụ</span><strong>${esc(b.lai_xe_ten)} ${b.lai_xe_sdt ? `· ${esc(b.lai_xe_sdt)}` : ""} (${b.so_nguoi} người đi)</strong></div>
      <div class="kv-row"><span>Thời gian công tác</span><strong>${fmtDate(b.tg_di_du_kien)} → ${fmtDate(b.tg_ve_du_kien)}</strong></div>
      <div class="kv-row"><span>Khung khóa chống trùng (±${SCHEDULE_CACHE.buffer}p)</span><strong>${fmtDate(b.khoa_bat_dau)} → ${fmtDate(b.khoa_ket_thuc)}</strong></div>
      <div class="kv-row"><span>Nội dung công tác</span><strong>${esc(b.noi_dung_cong_tac)}</strong></div>
      <div class="kv-row"><span>Lộ trình đi</span><strong>${esc(b.lo_trinh_di)}</strong></div>
      <div class="kv-row"><span>Lộ trình về</span><strong>${esc(b.lo_trinh_ve)}</strong></div>
    </div>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px">
      ${canDocx ? `<button class="btn btn-outline" onclick="downloadAuthFile('/api/orders/${b.ma_lenh}/docx', 'Lenh_dieu_xe_${b.ma_lenh}_T07.docx')">${IC.dl}<span>Tải Lệnh điều xe (.docx)</span></button>` : ""}
      ${USER.role_code === "phong_7" || USER.role_code === "ban_giam_doc" ? (b.trang_thai === "dang_thuc_hien" ? `<button class="btn btn-primary" onclick="hideModal(); navigate('gps')">${IC.map}<span>Xem trên bản đồ GPS</span></button>` : "") : ""}
      <button class="btn btn-outline" onclick="hideModal()">Đóng</button>
    </div>
  `);
}

function openSchedulePending(maPhieu) {
  const p = SCHEDULE_CACHE.pending.find(x => x.ma_phieu === maPhieu);
  if (!p) return;
  showModal(`Đề nghị chờ xếp xe · Phiếu #${p.ma_phieu}`, `
    <div class="kv-list">
      <div class="kv-row"><span>Tiến độ hồ sơ</span><strong>${statusTag(p.trang_thai)}</strong></div>
      <div class="kv-row"><span>Đơn vị đề nghị</span><strong>${esc(p.ten_don_vi)}</strong></div>
      <div class="kv-row"><span>Cán bộ đăng ký</span><strong>${esc(p.nguoi_muon_cap_bac ? p.nguoi_muon_cap_bac + " " : "")}${esc(p.nguoi_muon_ten)} ${p.nguoi_muon_sdt ? `· ${esc(p.nguoi_muon_sdt)}` : ""}</strong></div>
      <div class="kv-row"><span>Nhu cầu phương tiện</span><strong>${p.so_xe} xe · loại ${p.so_cho} chỗ (${p.so_nguoi} người đi)</strong></div>
      <div class="kv-row"><span>Thời gian dự kiến</span><strong>${fmtDate(p.tg_di_du_kien)} → ${fmtDate(p.tg_ve_du_kien)}</strong></div>
      <div class="kv-row"><span>Nội dung công tác</span><strong>${esc(p.noi_dung_cong_tac)}</strong></div>
      <div class="kv-row"><span>Lộ trình</span><strong>${esc(p.lo_trinh_di)}</strong></div>
    </div>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px">
      ${USER.role_code === "phong_7" && p.trang_thai === "cho_dieu_phoi" ? `<button class="btn btn-primary" onclick="hideModal(); navigate('dispatch')">${IC.car}<span>Chuyển sang Điều phối xếp xe</span></button>` : ""}
      <button class="btn btn-outline" onclick="hideModal()">Đóng</button>
    </div>
  `);
}

async function renderSchedule() {
  const canCreate = ["nguoi_de_nghi", "ld_don_vi", "phong_7"].includes(USER.role_code);
  const [data, units] = await Promise.all([api("/api/schedule"), api("/api/units")]);

  if (!SCHEDULE_STATE.focusDate) SCHEDULE_STATE.focusDate = data.today;
  if (!SCHEDULE_STATE.anchorDate) SCHEDULE_STATE.anchorDate = addDaysISO(data.today, -1);

  SCHEDULE_CACHE = {
    bookings: data.bookings,
    pending: data.pending_requests,
    buffer: data.buffer_minutes || 30,
  };

  setHeader(
    "Lịch sử dụng xe công vụ",
    `<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
      <div class="mode-switch">
        <button type="button" class="mode-btn ${SCHEDULE_STATE.mode === "week" ? "active" : ""}" onclick="setScheduleMode('week')">Thời khóa biểu 7 ngày</button>
        <button type="button" class="mode-btn ${SCHEDULE_STATE.mode === "day" ? "active" : ""}" onclick="setScheduleMode('day')">Timeline theo giờ</button>
      </div>
      ${canCreate ? `<button type="button" class="btn btn-primary" onclick="quickBookFromSchedule('${SCHEDULE_STATE.focusDate}', 7)">${IC.plus}<span>Đăng ký mượn xe</span></button>` : ""}
    </div>`
  );

  const vehicles = data.vehicles.filter(v => SCHEDULE_STATE.seats === "all" || String(v.so_cho) === SCHEDULE_STATE.seats);
  const vehIds = new Set(vehicles.map(v => v.ma_xe));
  const bookings = data.bookings.filter(b =>
    vehIds.has(b.ma_xe) &&
    (SCHEDULE_STATE.unit === "all" || String(b.ma_don_vi) === SCHEDULE_STATE.unit)
  );
  const pendings = data.pending_requests.filter(p =>
    (SCHEDULE_STATE.seats === "all" || String(p.so_cho) === SCHEDULE_STATE.seats) &&
    (SCHEDULE_STATE.unit === "all" || String(p.ma_don_vi) === SCHEDULE_STATE.unit)
  );

  const runningNow = data.bookings.filter(b => b.trang_thai === "dang_thuc_hien").length;
  const bookedUpcoming = data.bookings.filter(b => b.trang_thai === "da_ban_hanh").length;
  const focusBookings = bookings.filter(b => itemOverlapsDay(b.tg_di_du_kien, b.tg_ve_du_kien, SCHEDULE_STATE.focusDate));
  const focusPendings = pendings.filter(p => itemOverlapsDay(p.tg_di_du_kien, p.tg_ve_du_kien, SCHEDULE_STATE.focusDate));
  const busyVehOnFocus = new Set(focusBookings.filter(b => b.trang_thai !== "hoan_thanh").map(b => b.ma_xe));
  const freeOnFocus = vehicles.filter(v => !busyVehOnFocus.has(v.ma_xe) && v.trang_thai !== "bao_duong").length;

  // Build 7-day window
  const days = Array.from({ length: 7 }, (_, i) => addDaysISO(SCHEDULE_STATE.anchorDate, i));

  let mainBoardHtml = "";
  if (SCHEDULE_STATE.mode === "week") {
    mainBoardHtml = `
      <div class="tt-wrap">
        <table class="tt-matrix">
          <thead>
            <tr>
              <th>Phương tiện (${vehicles.length} xe)</th>
              ${days.map(dISO => {
                const isToday = dISO === data.today;
                const isSel = dISO === SCHEDULE_STATE.focusDate;
                return `<th class="${isToday ? "is-today" : ""} ${isSel ? "is-selected" : ""}" onclick="selectScheduleDay('${dISO}')" title="Bấm để xem danh sách chi tiết ngày ${fmtDayVN(dISO)}">
                  <div class="tt-day-top">
                    <span>${dowLabel(dISO)}</span>
                    ${isToday ? `<span class="tt-today-tag">Hôm nay</span>` : ""}
                  </div>
                  <div class="tt-day-num">${dISO.slice(8, 10)}/${dISO.slice(5, 7)}</div>
                </th>`;
              }).join("")}
            </tr>
          </thead>
          <tbody>
            ${vehicles.map(v => `
              <tr>
                <td>
                  <div class="veh-cell-plate">${esc(v.bien_kiem_soat)}</div>
                  <div class="veh-cell-sub">${esc(v.loai_xe)}</div>
                  <div class="veh-cell-state">${statusTag(v.trang_thai)}</div>
                </td>
                ${days.map(dISO => {
                  const colCls = `${dISO === data.today ? "col-today" : ""} ${dISO === SCHEDULE_STATE.focusDate ? "col-selected" : ""}`;
                  const cellTrips = bookings.filter(b => b.ma_xe === v.ma_xe && itemOverlapsDay(b.tg_di_du_kien, b.tg_ve_du_kien, dISO));
                  if (cellTrips.length > 0) {
                    return `<td class="${colCls}">${cellTrips.map(b => {
                      const pillCls = b.trang_thai === "dang_thuc_hien" ? "running" : (b.trang_thai === "hoan_thanh" ? "done" : "booked");
                      const stateWord = b.trang_thai === "dang_thuc_hien" ? "Đang chạy" : (b.trang_thai === "hoan_thanh" ? "Đã về" : "Đã xếp");
                      return `<button type="button" class="trip-pill ${pillCls}" onclick="openScheduleBooking(${b.ma_lenh})">
                        <div class="tp-time">
                          <span>${rangeOnDayLabel(b.tg_di_du_kien, b.tg_ve_du_kien, dISO)}</span>
                          ${b.trang_thai === "dang_thuc_hien" ? `<span class="tp-live" title="Đang chạy ngoài thực địa"></span>` : `<span style="font-weight:500;font-size:10.5px">${stateWord}</span>`}
                        </div>
                        <div class="tp-unit" title="${esc(b.ten_don_vi)}">${esc(b.ten_don_vi)}</div>
                        <div class="tp-who" title="Người mượn: ${esc(b.nguoi_muon_ten)} · Lái xe: ${esc(b.lai_xe_ten)}">${esc(b.nguoi_muon_ten)} · LX ${esc(b.lai_xe_ten.split(" ").slice(-1)[0])}</div>
                      </button>`;
                    }).join("")}</td>`;
                  }
                  const canBookSlot = canCreate && dISO >= data.today && v.trang_thai !== "bao_duong";
                  return `<td class="${colCls}">
                    <div class="slot-free ${canBookSlot ? "" : "readonly"}" ${canBookSlot ? `onclick="quickBookFromSchedule('${dISO}', ${v.so_cho})" title="Bấm để đăng ký mượn xe ${v.so_cho} chỗ ngày ${fmtDayVN(dISO)}"` : ""}>
                      ${dISO < data.today ? "—" : (canBookSlot ? "Trống · + Mượn" : "Trống lịch")}
                    </div>
                  </td>`;
                }).join("")}
              </tr>
            `).join("")}
            <tr class="pending-row">
              <td>
                <div class="veh-cell-plate" style="color:var(--amber)">Chờ duyệt / xếp xe</div>
                <div class="veh-cell-sub">Đề nghị các đơn vị đã gửi</div>
              </td>
              ${days.map(dISO => {
                const dayP = pendings.filter(p => itemOverlapsDay(p.tg_di_du_kien, p.tg_ve_du_kien, dISO));
                if (dayP.length === 0) return `<td><div style="text-align:center;color:#c7c3b5;font-size:11.5px;padding-top:14px">—</div></td>`;
                return `<td>${dayP.map(p => `
                  <button type="button" class="trip-pill pending" onclick="openSchedulePending(${p.ma_phieu})">
                    <div class="tp-time"><span>${rangeOnDayLabel(p.tg_di_du_kien, p.tg_ve_du_kien, dISO)}</span><span>${p.so_cho} chỗ</span></div>
                    <div class="tp-unit" title="${esc(p.ten_don_vi)}">${esc(p.ten_don_vi)}</div>
                    <div class="tp-who">${esc(p.nguoi_muon_ten)}</div>
                  </button>
                `).join("")}</td>`;
              }).join("")}
            </tr>
          </tbody>
        </table>
      </div>
    `;
  } else {
    // Hourly timeline 05:00 -> 22:00 (17 hours = 1020 minutes, offset 300m)
    const START_MIN = 300;
    const SPAN_MIN = 1020;
    const hours = Array.from({ length: 17 }, (_, i) => `${String(5 + i).padStart(2, "0")}h`);
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const showNowLine = SCHEDULE_STATE.focusDate === data.today && nowMin >= START_MIN && nowMin <= START_MIN + SPAN_MIN;
    const nowLeftPct = ((nowMin - START_MIN) / SPAN_MIN) * 100;

    mainBoardHtml = `
      <div class="tl-wrap">
        <div class="tl-inner">
          <div class="tl-head">
            <div class="tl-head-veh">Phương tiện · Ngày ${fmtDayVN(SCHEDULE_STATE.focusDate)}</div>
            <div class="tl-hours">${hours.map(h => `<span>${h}</span>`).join("")}</div>
          </div>
          ${vehicles.map(v => {
            const vTrips = bookings.filter(b => b.ma_xe === v.ma_xe && itemOverlapsDay(b.tg_di_du_kien, b.tg_ve_du_kien, SCHEDULE_STATE.focusDate));
            const bars = vTrips.map(b => {
              const [sM, eM] = minutesOnDay(b.tg_di_du_kien, b.tg_ve_du_kien, SCHEDULE_STATE.focusDate);
              const [ksM, keM] = minutesOnDay(b.khoa_bat_dau, b.khoa_ket_thuc, SCHEDULE_STATE.focusDate);
              const clampPct = m => Math.max(0, Math.min(100, ((m - START_MIN) / SPAN_MIN) * 100));
              const left = clampPct(sM);
              const right = clampPct(eM);
              const width = Math.max(4, right - left);
              const bLeft = clampPct(ksM);
              const bRight = clampPct(keM);
              const bWidth = Math.max(width, bRight - bLeft);
              const cls = b.trang_thai === "dang_thuc_hien" ? "running" : (b.trang_thai === "hoan_thanh" ? "done" : "booked");
              return `
                ${b.trang_thai !== "hoan_thanh" ? `<div class="tl-buffer" style="left:${bLeft.toFixed(2)}%;width:${bWidth.toFixed(2)}%" title="Khóa đệm chống trùng ±${SCHEDULE_CACHE.buffer} phút: ${fmtDate(b.khoa_bat_dau)} → ${fmtDate(b.khoa_ket_thuc)}"></div>` : ""}
                <div class="tl-block ${cls}" style="left:${left.toFixed(2)}%;width:${width.toFixed(2)}%" onclick="openScheduleBooking(${b.ma_lenh})" title="${esc(b.ten_don_vi)} · ${esc(b.nguoi_muon_ten)} (${rangeOnDayLabel(b.tg_di_du_kien, b.tg_ve_du_kien, SCHEDULE_STATE.focusDate)})">
                  <strong>${rangeOnDayLabel(b.tg_di_du_kien, b.tg_ve_du_kien, SCHEDULE_STATE.focusDate)} · ${esc(b.ten_don_vi)}</strong>
                  <small>Người mượn: ${esc(b.nguoi_muon_ten)} · LX: ${esc(b.lai_xe_ten)}</small>
                </div>
              `;
            }).join("");
            return `
              <div class="tl-row">
                <div class="tl-veh">
                  <div class="veh-cell-plate">${esc(v.bien_kiem_soat)}</div>
                  <div class="veh-cell-sub">${esc(v.loai_xe)}</div>
                </div>
                <div class="tl-track">
                  ${showNowLine ? `<div class="tl-now-line" style="left:${nowLeftPct.toFixed(2)}%" title="Thời điểm hiện tại"></div>` : ""}
                  ${bars || `<div style="padding:23px 14px;font-size:12px;color:#b0bdb4">Trống lịch cả ngày ${canCreate && SCHEDULE_STATE.focusDate >= data.today ? `— <a href="javascript:void(0)" style="color:var(--green);font-weight:600;text-decoration:none" onclick="quickBookFromSchedule('${SCHEDULE_STATE.focusDate}', ${v.so_cho})">+ Đăng ký mượn xe này</a>` : ""}</div>`}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }

  const c = document.getElementById("content");
  c.innerHTML = `
    <div class="metrics-4">
      <div class="metric-box"><span class="m-label">Xe đang chạy hôm nay</span><span class="m-val">${runningNow}</span></div>
      <div class="metric-box"><span class="m-label">Chuyến đã xếp lịch tới</span><span class="m-val">${bookedUpcoming}</span></div>
      <div class="metric-box"><span class="m-label">Đề nghị chờ xếp xe</span><span class="m-val">${data.pending_requests.length}</span></div>
      <div class="metric-box"><span class="m-label">Xe trống ngày ${SCHEDULE_STATE.focusDate.slice(8, 10)}/${SCHEDULE_STATE.focusDate.slice(5, 7)}</span><span class="m-val">${freeOnFocus}/${vehicles.length}</span></div>
    </div>

    <div class="sched-toolbar">
      <div class="sched-nav">
        <button type="button" class="btn btn-outline btn-sm" onclick="shiftScheduleRange(-1, '${data.today}')">‹ ${SCHEDULE_STATE.mode === "week" ? "7 ngày trước" : "Ngày trước"}</button>
        <input type="date" value="${SCHEDULE_STATE.focusDate}" onchange="pickScheduleDate(this.value)" aria-label="Chọn ngày xem lịch" />
        <button type="button" class="btn btn-outline btn-sm" onclick="shiftScheduleRange(0, '${data.today}')">Hôm nay (${fmtDayVN(data.today).slice(0, 5)})</button>
        <button type="button" class="btn btn-outline btn-sm" onclick="shiftScheduleRange(1, '${data.today}')">${SCHEDULE_STATE.mode === "week" ? "7 ngày tới" : "Ngày sau"} ›</button>
      </div>
      <div class="sched-filters">
        <select onchange="SCHEDULE_STATE.unit=this.value; renderSchedule()" aria-label="Lọc theo đơn vị">
          <option value="all">Tất cả đơn vị mượn</option>
          ${units.map(u => `<option value="${u.ma_don_vi}" ${SCHEDULE_STATE.unit === String(u.ma_don_vi) ? "selected" : ""}>${esc(u.ten_don_vi)}</option>`).join("")}
        </select>
        <select onchange="SCHEDULE_STATE.seats=this.value; renderSchedule()" aria-label="Lọc theo số chỗ">
          <option value="all">Tất cả loại chỗ</option>
          <option value="5" ${SCHEDULE_STATE.seats === "5" ? "selected" : ""}>Xe 5 chỗ</option>
          <option value="7" ${SCHEDULE_STATE.seats === "7" ? "selected" : ""}>Xe 7 chỗ</option>
          <option value="12" ${SCHEDULE_STATE.seats === "12" ? "selected" : ""}>Xe 12 chỗ</option>
          <option value="16" ${SCHEDULE_STATE.seats === "16" ? "selected" : ""}>Xe 16 chỗ</option>
        </select>
      </div>
    </div>

    <div class="sched-legend">
      <span class="leg-item"><span class="leg-dot running"></span>Đang chạy thực tế</span>
      <span class="leg-item"><span class="leg-dot booked"></span>Đã xếp lịch (cấp Lệnh)</span>
      <span class="leg-item"><span class="leg-dot pending"></span>Đề nghị chờ duyệt / xếp xe</span>
      <span class="leg-item"><span class="leg-dot done"></span>Đã hoàn tất</span>
      ${SCHEDULE_STATE.mode === "day" ? `<span class="leg-item"><span class="leg-buf"></span>Vùng khóa đệm ±${SCHEDULE_CACHE.buffer} phút chống trùng lịch</span>` : `<span style="margin-left:auto;font-size:12px">Bấm vào từng ô chuyến xe để xem người mượn, SĐT &amp; lộ trình</span>`}
    </div>

    ${mainBoardHtml}

    <div class="section-head">
      <h3>Chi tiết mượn xe &amp; hoạt động ngày ${dowLabel(SCHEDULE_STATE.focusDate)}, ${fmtDayVN(SCHEDULE_STATE.focusDate)} · ${focusBookings.length + focusPendings.length} lượt</h3>
    </div>
    <div class="clean-table-wrap">
      <table class="clean-table">
        <thead>
          <tr>
            <th>Khung giờ</th>
            <th>Phương tiện</th>
            <th>Đơn vị sử dụng</th>
            <th>Người mượn xe</th>
            <th>Lái xe</th>
            <th>Nội dung &amp; lộ trình</th>
            <th>Trạng thái</th>
          </tr>
        </thead>
        <tbody>
          ${focusBookings.length === 0 && focusPendings.length === 0 ? `
            <tr><td colspan="7" style="text-align:center;color:var(--muted);padding:26px">
              Ngày ${fmtDayVN(SCHEDULE_STATE.focusDate)} chưa có chuyến xe nào được đăng ký — tất cả phương tiện đang trống lịch.
            </td></tr>
          ` : ""}
          ${focusBookings.map(b => `
            <tr style="cursor:pointer" onclick="openScheduleBooking(${b.ma_lenh})">
              <td style="white-space:nowrap;font-weight:600">${rangeOnDayLabel(b.tg_di_du_kien, b.tg_ve_du_kien, SCHEDULE_STATE.focusDate)}<span class="sub-line">Đệm: ${extractTimePart(b.khoa_bat_dau)}–${extractTimePart(b.khoa_ket_thuc)}</span></td>
              <td><b>${esc(b.bien_kiem_soat)}</b><span class="sub-line">${esc(b.loai_xe)}</span></td>
              <td>${esc(b.ten_don_vi)}</td>
              <td>${esc(b.nguoi_muon_cap_bac ? b.nguoi_muon_cap_bac + " " : "")}${esc(b.nguoi_muon_ten)}<span class="sub-line">${esc(b.nguoi_muon_sdt || "")} · ${b.so_nguoi} người</span></td>
              <td>${esc(b.lai_xe_ten)}<span class="sub-line">${esc(b.lai_xe_sdt || "")}</span></td>
              <td>${esc(b.noi_dung_cong_tac)}<span class="sub-line">${esc(b.lo_trinh_di)}</span></td>
              <td>${statusTag(b.trang_thai)}</td>
            </tr>
          `).join("")}
          ${focusPendings.map(p => `
            <tr style="cursor:pointer" onclick="openSchedulePending(${p.ma_phieu})">
              <td style="white-space:nowrap;font-weight:600">${rangeOnDayLabel(p.tg_di_du_kien, p.tg_ve_du_kien, SCHEDULE_STATE.focusDate)}<span class="sub-line">Phiếu #${p.ma_phieu}</span></td>
              <td><span style="color:var(--amber);font-weight:600">Chờ xếp xe ${p.so_cho} chỗ</span><span class="sub-line">Yêu cầu ${p.so_xe} xe</span></td>
              <td>${esc(p.ten_don_vi)}</td>
              <td>${esc(p.nguoi_muon_cap_bac ? p.nguoi_muon_cap_bac + " " : "")}${esc(p.nguoi_muon_ten)}<span class="sub-line">${esc(p.nguoi_muon_sdt || "")} · ${p.so_nguoi} người</span></td>
              <td><span style="color:var(--muted)">Chưa phân công</span></td>
              <td>${esc(p.noi_dung_cong_tac)}<span class="sub-line">${esc(p.lo_trinh_di)}</span></td>
              <td>${statusTag(p.trang_thai)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

// ================= KHỞI ĐỘNG (Vào thẳng giao diện có menu bên trái!) =================
document.getElementById("login-form").addEventListener("submit", e => {
  e.preventDefault();
  doLogin(document.getElementById("login-user").value, document.getElementById("login-pass").value);
});

(async function boot() {
  if (TOKEN) {
    try {
      USER = await api("/api/me");
      enterApp();
      return;
    } catch {
      TOKEN = null;
      localStorage.removeItem("t07_token");
    }
  }
  // Nếu chưa chủ động bấm Đăng xuất thì tự động mở vào giao diện chính luôn (vai trò Phòng 7)
  if (!localStorage.getItem("t07_logged_out")) {
    await doLogin("phong7", "123456", true);
  } else {
    document.getElementById("login-view").classList.remove("hidden");
  }
})();
