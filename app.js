import { auth, db, ADMIN_EMAILS, CATEGORIES } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { ref, get, runTransaction } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

export let currentUser = null;

export function initShell() {
  const savedTheme = localStorage.getItem("playsmode-theme") || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);
  const themeBtns = document.querySelectorAll(".theme-btn");
  themeBtns.forEach(btn => {
    if(btn.dataset.theme === savedTheme) btn.classList.add("active");
    btn.addEventListener("click", () => {
      const newTheme = btn.dataset.theme;
      document.documentElement.setAttribute("data-theme", newTheme);
      localStorage.setItem("playsmode-theme", newTheme);
      themeBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
    });
  });

  const menuBtn = document.getElementById("menuBtn");
  const closeBtn = document.getElementById("closeDrawer");
  const drawer = document.getElementById("drawer");
  const overlay = document.getElementById("drawerOverlay");

  function toggleDrawer(open) {
    if(!drawer) return;
    if(open) { drawer.classList.add("active"); overlay.classList.add("active"); }
    else { drawer.classList.remove("active"); overlay.classList.remove("active"); }
  }
  if(menuBtn) menuBtn.addEventListener("click", () => toggleDrawer(true));
  if(closeBtn) closeBtn.addEventListener("click", () => toggleDrawer(false));
  if(overlay) overlay.addEventListener("click", () => toggleDrawer(false));

  const y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  onAuthStateChanged(auth, (user) => {
    currentUser = user;
    const isAdmin = !!user && ADMIN_EMAILS.includes(user.email);
    const actionsDiv = document.getElementById("userActions");
    const navProfile = document.getElementById("navProfile");

    if (navProfile) navProfile.href = user ? "profile.html" : "login.html";

    if (actionsDiv) {
      if (user) {
        actionsDiv.innerHTML = `
          <h4>Account</h4>
          <a href="profile.html" class="drawer-link"><span class="ico">👤</span> ${user.displayName || user.email.split("@")[0]}</a>
          ${isAdmin ? `<a href="admin.html" class="drawer-link" style="color:var(--accent);"><span class="ico">⚡</span> Admin Panel</a>` : ""}
          <a href="#" class="drawer-link" id="drawerSignOut"><span class="ico">🚪</span> Sign Out</a>
        `;
        document.getElementById("drawerSignOut").addEventListener("click", async (e) => {
          e.preventDefault(); await signOut(auth); location.href = "index.html";
        });
      } else {
        actionsDiv.innerHTML = `<h4>Account</h4><a href="login.html" class="drawer-link"><span class="ico">🔑</span> Sign In / Register</a>`;
      }
    }
  });
}

export function toast(msg, type = "info", ms = 3000) {
  const wrap = document.getElementById("toastWrap");
  if (!wrap) return console.log(msg);
  const el = document.createElement("div");
  el.className = "toast " + type;
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), ms);
}

export function formatCount(n) {
  n = Number(n) || 0;
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1) + "K";
  return String(n);
}

export function escapeHtml(str) {
  return String(str == null ? "" : str).replace(/[&<>"']/g, (s) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[s] || s));
}

export async function fetchResources() {
  const snap = await get(ref(db, "resources"));
  if (!snap.exists()) return [];
  return Object.entries(snap.val()).map(([id, r]) => ({ id, ...r }));
}

export async function getResource(id) {
  if (!id) return null;
  const snap = await get(ref(db, "resources/" + id));
  return snap.exists() ? { id, ...snap.val() } : null;
}

export function resourceCard(r) {
  const cat = CATEGORIES.find((c) => c.id === r.category);
  const thumb = r.thumbnailUrl || "https://placehold.co/640x400/161b22/2ea043?text=PlaysMode";
  return `
    <a class="card" href="resource.html?id=${encodeURIComponent(r.id)}">
      <div class="card-thumb">
        ${cat ? `<span class="card-badge" style="position:absolute;top:8px;left:8px;background:rgba(0,0,0,0.8);color:#fff;padding:2px 8px;border-radius:4px;font-size:10px;font-weight:800;backdrop-filter:blur(4px);">${cat.icon} ${cat.name}</span>` : ""}
        <img src="${escapeHtml(thumb)}" alt="${escapeHtml(r.title)}" loading="lazy" />
      </div>
      <div class="card-body">
        <div class="card-title">${escapeHtml(r.title)}</div>
        <div class="card-meta">
          <span>↓ ${formatCount(r.downloads || 0)}</span>
          ${r.mcVersion ? `<span>• v${escapeHtml(r.mcVersion)}</span>` : ""}
        </div>
      </div>
    </a>`;
}

export function skeletonGrid(el, count = 4) {
  if (!el) return;
  el.innerHTML = Array(count).fill('<div class="skeleton"></div>').join("");
}

export async function downloadResource(id, fileUrl) {
  if (!fileUrl) { toast("⚠️ Link not available.", "error"); throw new Error("No link"); }
  try { await runTransaction(ref(db, "resources/" + id + "/downloads"), (cur) => (cur || 0) + 1); } catch (e) {}
  window.open(fileUrl, "_blank");
  toast("✅ Download started!", "success");
}