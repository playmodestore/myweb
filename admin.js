import { auth, db, ADMIN_EMAILS, CATEGORIES } from "./firebase-config.js";
import { initShell, toast, escapeHtml, fetchResources } from "./app.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { ref as dbRef, push, set, remove } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

initShell();
const root = document.getElementById("adminRoot");

onAuthStateChanged(auth, (user) => {
  if (!user || !ADMIN_EMAILS.includes(user.email)) {
    root.innerHTML = `<div class="panel" style="text-align:center; margin-top:20px;"><h2 style="color:var(--danger); margin-bottom:8px;">⛔ Access Denied</h2><a href="login.html" class="btn btn-primary">Login</a></div>`;
    return;
  }
  renderDashboard();
});

function renderDashboard() {
  root.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px;">
      <h1 style="font-size:22px; font-weight:800;">⚡ Admin Dashboard</h1>
    </div>
    <div style="display:flex; gap:8px; margin-bottom:16px;">
      <button class="btn btn-primary btn-sm" onclick="window.switchTab('upload')" id="tab-upload">⬆️ Add New</button>
      <button class="btn btn-ghost btn-sm" onclick="window.switchTab('manage')" id="tab-manage">🗂️ Manage</button>
    </div>
    <div id="adminPanel"></div>
  `;
  window.switchTab = (tab) => {
    document.querySelectorAll('[id^="tab-"]').forEach(b => b.className = 'btn btn-ghost btn-sm');
    document.getElementById('tab-' + tab).className = 'btn btn-primary btn-sm';
    if (tab === "upload") renderUpload(document.getElementById("adminPanel"));
    if (tab === "manage") renderManage(document.getElementById("adminPanel"));
  };
  window.switchTab('upload');
}

function renderUpload(panel) {
  panel.innerHTML = `
    <form id="uploadForm" class="panel">
      <div class="form-group"><label>Resource Title *</label><input id="fTitle" class="input" type="text" required placeholder="e.g. Super Sword Mod" /></div>
      <div style="display:flex; gap:10px;">
        <div class="form-group" style="flex:1;"><label>Category *</label><select id="fCategory" class="select" required>${CATEGORIES.map(c => `<option value="${c.id}">${c.icon} ${c.name}</option>`).join("")}</select></div>
        <div class="form-group" style="flex:1;"><label>Version</label><input id="fVersion" class="input" type="text" placeholder="1.21" /></div>
      </div>
      <div class="form-group"><label>Thumbnail Image URL *</label><input id="fThumbUrl" class="input" type="url" required placeholder="https://example.com/image.jpg" /></div>
      <div class="form-group"><label>Download Link *</label><input id="fDownloadUrl" class="input" type="url" required placeholder="https://drive.google.com/..." /></div>
      <div class="form-group"><label>Description</label><textarea id="fDesc" class="textarea" placeholder="Describe your mod..."></textarea></div>
      <div style="display:flex; gap:8px; align-items:center; margin-bottom:16px;">
        <input type="checkbox" id="fFeatured" style="width:16px; height:16px; accent-color:var(--accent);" />
        <label for="fFeatured" style="font-size:13px; font-weight:600; cursor:pointer;">⭐ Mark as Featured</label>
      </div>
      <button class="btn btn-primary" type="submit" id="btnUpload" style="width:100%;">🚀 Save Resource</button>
    </form>
  `;

  document.getElementById("uploadForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("btnUpload");
    btn.disabled = true; btn.textContent = "Saving...";
    const title = document.getElementById("fTitle").value.trim();
    const category = document.getElementById("fCategory").value;
    const mcVersion = document.getElementById("fVersion").value.trim();
    const thumbnailUrl = document.getElementById("fThumbUrl").value.trim();
    const fileUrl = document.getElementById("fDownloadUrl").value.trim();
    const description = document.getElementById("fDesc").value.trim();
    const featured = document.getElementById("fFeatured").checked;

    try {
      const newRef = push(dbRef(db, "resources"));
      await set(newRef, { title, category, mcVersion, description, featured, thumbnailUrl, fileUrl, downloads: 0, createdAt: Date.now(), creator: "EpicoPlaysYT" });
      toast("✅ Resource Added!", "success");
      window.switchTab('manage');
    } catch (err) { toast("❌ Failed: " + err.message, "error"); btn.disabled = false; btn.textContent = "🚀 Save Resource"; }
  });
}

async function renderManage(panel) {
  panel.innerHTML = `<div class="skeleton"></div>`;
  try {
    const all = await fetchResources();
    if(!all.length) { panel.innerHTML = `<div class="empty">No resources yet.</div>`; return; }
    panel.innerHTML = `<div class="panel" style="overflow-x:auto; padding:0;"><table style="width:100%; border-collapse:collapse; font-size:13px;"><thead><tr style="background:var(--bg-sunk); border-bottom:1px solid var(--border);"><th style="padding:10px; text-align:left;">Title</th><th style="padding:10px; text-align:left;">Action</th></tr></thead><tbody>
      ${all.map(r => `<tr style="border-bottom:1px solid var(--border);"><td style="padding:10px; font-weight:600;">${escapeHtml(r.title)}</td><td style="padding:10px;"><button onclick="window.deleteRes('${r.id}')" class="btn btn-danger btn-sm">Delete</button></td></tr>`).join("")}
    </tbody></table></div>`;
    window.deleteRes = async (id) => {
      if(!confirm("Delete this resource?")) return;
      try { await remove(dbRef(db, `resources/${id}`)); toast("🗑️ Deleted", "success"); renderManage(panel); } catch (e) { toast("❌ Error", "error"); }
    }
  } catch (e) { panel.innerHTML = `<div class="empty">Error loading table.</div>`; }
}