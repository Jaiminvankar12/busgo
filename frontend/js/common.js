const API_BASE = "http://localhost:5000/api";

// ---------- Session ----------
function saveSession(token, user) {
  localStorage.setItem("busgo_token", token);
  localStorage.setItem("busgo_user", JSON.stringify(user));
}
function clearSession() {
  localStorage.removeItem("busgo_token");
  localStorage.removeItem("busgo_user");
}
function getToken() { return localStorage.getItem("busgo_token"); }
function getUser() {
  try { return JSON.parse(localStorage.getItem("busgo_user")); } catch (e) { return null; }
}
function requireAuth() {
  if (!getToken()) { window.location.href = "login.html"; return false; }
  return true;
}

// ---------- API ----------
async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  const token = getToken();
  if (token) headers["Authorization"] = "Bearer " + token;
  const res = await fetch(API_BASE + path, { ...options, headers });
  let data = {};
  try { data = await res.json(); } catch (e) {}
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}

// ---------- TOAST (green success / red error / blue info) ----------
function ensureToastContainer() {
  let c = document.getElementById("toastContainer");
  if (!c) {
    c = document.createElement("div");
    c.id = "toastContainer";
    c.className = "toast-container";
    document.body.appendChild(c);
  }
  return c;
}

function toast(message, type = "success", duration = 3200) {
  const container = ensureToastContainer();
  const el = document.createElement("div");
  el.className = `toast toast-${type}`;
  el.setAttribute("role", "status");

  const icon = type === "success" ? "✓" : type === "error" ? "✕" : type === "info" ? "i" : "!";

  el.innerHTML = `
    <span class="toast-icon">${icon}</span>
    <span class="toast-message"></span>
    <button class="toast-close" aria-label="Close">×</button>
    <span class="toast-progress"></span>
  `;
  el.querySelector(".toast-message").textContent = message;

  container.appendChild(el);

  const remove = () => {
    el.classList.add("toast-hide");
    setTimeout(() => el.remove(), 220);
  };

  el.querySelector(".toast-close").addEventListener("click", remove);

  // Progress bar animation
  const bar = el.querySelector(".toast-progress");
  bar.style.animationDuration = duration + "ms";

  setTimeout(remove, duration);
}

// Shorthand helpers
const toastSuccess = (m, d) => toast(m, "success", d);
const toastError   = (m, d) => toast(m, "error", d);
const toastInfo    = (m, d) => toast(m, "info", d);

// ---------- Navbar ----------
function renderNavbar() {
  const nav = document.getElementById("navbar");
  if (!nav) return;
  const user = getUser();
  const right = user
    ? `<a href="my-bookings.html">My Bookings</a>
       <a href="#" id="logoutBtn">Logout (${user.name.split(" ")[0]})</a>`
    : `<a href="login.html">Login</a>
       <a href="register.html" class="btn-nav">Register</a>`;
  nav.innerHTML = `
    <a href="index.html" class="brand">Bus<span>Go</span></a>
    <nav>
      <a href="index.html">Home</a>
      <a href="index.html#search">Search Buses</a>
      ${right}
    </nav>`;
  const logout = document.getElementById("logoutBtn");
  if (logout) {
    logout.addEventListener("click", (e) => {
      e.preventDefault();
      clearSession();
      toastInfo("You have been logged out.");
      setTimeout(() => (window.location.href = "index.html"), 500);
    });
  }
}

// ---------- Legacy inline alert helpers (kept for existing pages) ----------
function showMessage(el, message, type = "error") {
  if (!el) return;
  el.className = "alert alert-" + type;
  el.textContent = message;
  el.classList.remove("hidden");
}
function hideMessage(el) { if (el) el.classList.add("hidden"); }

// ---------- Formatting ----------
function formatCurrency(n) { return "₹" + Number(n).toLocaleString("en-IN"); }
function formatDate(d) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

// ---------- Booking flow ----------
function setFlow(k, v) { sessionStorage.setItem("busgo_" + k, JSON.stringify(v)); }
function getFlow(k) {
  try { return JSON.parse(sessionStorage.getItem("busgo_" + k)); } catch (e) { return null; }
}
function clearFlow() {
  ["selected_bus","travel_date","selected_seats","passengers","last_booking"]
    .forEach((k) => sessionStorage.removeItem("busgo_" + k));
}

document.addEventListener("DOMContentLoaded", renderNavbar);
// ---------- Auth helpers ----------
function saveSession(token, user) {
  localStorage.setItem("busgo_token", token);
  localStorage.setItem("busgo_user", JSON.stringify(user));
}
function clearSession() {
  localStorage.removeItem("busgo_token");
  localStorage.removeItem("busgo_user");
}
function getToken() { return localStorage.getItem("busgo_token"); }
function getUser() {
  try { return JSON.parse(localStorage.getItem("busgo_user")); }
  catch (e) { return null; }
}
function requireAuth() {
  if (!getToken()) {
    window.location.href = "login.html";
    return false;
  }
  return true;
}

// ---------- API helper ----------
async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  const token = getToken();
  if (token) headers["Authorization"] = "Bearer " + token;

  const res = await fetch(API_BASE + path, { ...options, headers });
  let data = {};
  try { data = await res.json(); } catch (e) { data = {}; }
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

// ---------- Navbar rendering ----------
function renderNavbar() {
  const nav = document.getElementById("navbar");
  if (!nav) return;
  const user = getUser();
  const right = user
    ? `<a href="my-bookings.html">My Bookings</a>
       <a href="#" id="logoutBtn">Logout (${user.name.split(" ")[0]})</a>`
    : `<a href="login.html">Login</a>
       <a href="register.html" class="btn-nav">Register</a>`;

  nav.innerHTML = `
    <a href="index.html" class="brand">Bus<span>Go</span></a>
    <nav>
      <a href="index.html">Home</a>
      <a href="index.html#search">Search Buses</a>
      ${right}
    </nav>
  `;

  const logout = document.getElementById("logoutBtn");
  if (logout) {
    logout.addEventListener("click", (e) => {
      e.preventDefault();
      clearSession();
      window.location.href = "index.html";
    });
  }
}

// ---------- Flash message ----------
function showMessage(el, message, type = "error") {
  if (!el) return;
  el.className = "alert alert-" + type;
  el.textContent = message;
  el.classList.remove("hidden");
}
function hideMessage(el) {
  if (!el) return;
  el.classList.add("hidden");
}

// ---------- Formatting ----------
function formatCurrency(n) {
  return "₹" + Number(n).toLocaleString("en-IN");
}
function formatDate(d) {
  if (!d) return "";
  const dt = new Date(d);
  return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function todayISO() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

// ---------- Session storage for booking flow ----------
function setFlow(key, value) { sessionStorage.setItem("busgo_" + key, JSON.stringify(value)); }
function getFlow(key) {
  try { return JSON.parse(sessionStorage.getItem("busgo_" + key)); }
  catch (e) { return null; }
}
function clearFlow() {
  ["selected_bus", "travel_date", "selected_seats", "passengers", "last_booking"].forEach(
    (k) => sessionStorage.removeItem("busgo_" + k)
  );
}

// Run navbar on every page
document.addEventListener("DOMContentLoaded", renderNavbar);