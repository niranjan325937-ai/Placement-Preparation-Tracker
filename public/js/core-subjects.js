/**
 * core-subjects.js
 * ----------------
 * Manages Core CS Subjects: DBMS, Operating Systems, Computer Networks & OOP.
 */

import {
  getCollection,
  initUserSession,
  addItem,
  updateItem,
  deleteItem,
  loadStarterRoadmap
} from "./store.js";
import { requireAuth } from "./auth.js";
import {
  initAppShell,
  updateShellUser,
  ICONS,
  escapeHtml,
  openModal,
  closeModal,
  showToast,
  statusClass
} from "./ui.js";

initAppShell({
  pageId: "core-subjects",
  title: "Core CS Subjects",
  subtitle: "DBMS, Operating Systems, Computer Networks & OOP concepts"
});

const SUBJECTS = ["All", "DBMS", "OS", "CN", "OOP"];
const SUBJECT_META = {
  DBMS: { full: "DBMS & SQL", fill: "info", badge: "badge-info" },
  OS: { full: "Operating Systems", fill: "warning", badge: "badge-warning" },
  CN: { full: "Computer Networks", fill: "accent", badge: "badge-primary" },
  OOP: { full: "OOP Concepts", fill: "success", badge: "badge-success" }
};

let activeSubject = "All";
let currentItems = [];

const summaryEl = document.getElementById("coreSummaryGrid");
const tabsEl = document.getElementById("coreTabs");
const gridEl = document.getElementById("coreCardsGrid");
const emptyEl = document.getElementById("coreEmptyState");

function renderSummary(items) {
  summaryEl.innerHTML = ["DBMS", "OS", "CN", "OOP"]
    .map((subj) => {
      const subset = items.filter((i) => i.subject === subj);
      const done = subset.filter((i) => i.status === "Done").length;
      const pct = subset.length ? Math.round((done / subset.length) * 100) : 0;
      const meta = SUBJECT_META[subj];
      return `
        <article class="stat-card">
          <div class="stat-top">
            <span class="stat-label">${meta.full}</span>
            <span class="badge ${meta.badge}">${subj}</span>
          </div>
          <div class="stat-value">${pct}%</div>
          <div class="progress-track"><div class="progress-fill ${meta.fill}" style="width:${pct}%"></div></div>
          <div class="stat-foot">
            <span>${done} of ${subset.length} revised</span>
            <span>${subset.filter((i) => i.confidence === "High").length} confident</span>
          </div>
        </article>`;
    })
    .join("");
}

function renderTabs(items) {
  tabsEl.innerHTML = SUBJECTS.map((subj) => {
    const count = subj === "All" ? items.length : items.filter((i) => i.subject === subj).length;
    return `<button type="button" class="tab-btn ${activeSubject === subj ? "active" : ""}" data-subj="${subj}">
      ${subj} <span class="tab-count">${count}</span>
    </button>`;
  }).join("");
}

function confidenceBadge(conf) {
  if (conf === "High") return "badge-success";
  if (conf === "Low") return "badge-danger";
  return "badge-warning";
}

function renderCards() {
  const items = currentItems;
  renderSummary(items);
  renderTabs(items);

  const query = document.getElementById("coreSearch").value.trim().toLowerCase();
  const conf = document.getElementById("coreConfidenceFilter").value;

  const filtered = items.filter((item) => {
    const matchSubj = activeSubject === "All" || item.subject === activeSubject;
    const matchConf = conf === "All" || item.confidence === conf;
    const matchQuery =
      !query ||
      item.topic.toLowerCase().includes(query) ||
      (item.notes || "").toLowerCase().includes(query);
    return matchSubj && matchConf && matchQuery;
  });

  if (!filtered.length) {
    gridEl.innerHTML = "";
    emptyEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">${ICONS.book}</div>
        <h3>No concepts match your filter</h3>
        <p>Load the Starter Roadmap concepts or add your own revision notes.</p>
      </div>`;
    return;
  }

  emptyEl.innerHTML = "";
  gridEl.innerHTML = filtered
    .map((item) => {
      const meta = SUBJECT_META[item.subject] || { badge: "badge-neutral" };
      return `
        <article class="topic-card">
          <div class="topic-card-head">
            <div>
              <div style="display:flex;gap:0.35rem;flex-wrap:wrap;margin-bottom:0.45rem;">
                <span class="badge ${meta.badge}">${escapeHtml(item.subject)}</span>
                <span class="badge ${confidenceBadge(item.confidence)}">${escapeHtml(item.confidence)} confidence</span>
              </div>
              <h3>${escapeHtml(item.topic)}</h3>
            </div>
            <div class="row-actions">
              <button type="button" class="icon-btn sm" data-edit="${escapeHtml(item.id)}" aria-label="Edit">${ICONS.edit}</button>
              <button type="button" class="icon-btn sm danger" data-delete="${escapeHtml(item.id)}" aria-label="Delete">${ICONS.trash}</button>
            </div>
          </div>

          ${item.notes ? `<div class="topic-notes">${escapeHtml(item.notes)}</div>` : `<div class="text-xs text-muted">No revision notes added yet.</div>`}

          <div class="topic-card-foot">
            <select class="status-select ${statusClass(item.status)}" data-status-id="${escapeHtml(item.id)}" aria-label="Revision status">
              <option value="Not Started" ${item.status === "Not Started" ? "selected" : ""}>Not Started</option>
              <option value="In Progress" ${item.status === "In Progress" ? "selected" : ""}>In Progress</option>
              <option value="Done" ${item.status === "Done" ? "selected" : ""}>Done</option>
            </select>
            <button type="button" class="btn btn-ghost btn-sm" data-cycle-conf="${escapeHtml(item.id)}">
              Boost Conf.
            </button>
          </div>
        </article>`;
    })
    .join("");
}

function openCoreModal(item = null) {
  document.getElementById("coreModalTitle").textContent = item ? "Edit Core Concept" : "Add Core Concept";
  document.getElementById("coreId").value = item?.id || "";
  document.getElementById("coreSubject").value = item?.subject || (activeSubject === "All" ? "DBMS" : activeSubject);
  document.getElementById("coreTopic").value = item?.topic || "";
  document.getElementById("coreConfidence").value = item?.confidence || "Medium";
  document.getElementById("coreStatus").value = item?.status || "Not Started";
  document.getElementById("coreNotes").value = item?.notes || "";
  openModal("coreModal");
}

document.getElementById("openCoreModalBtn").addEventListener("click", () => openCoreModal());

document.getElementById("coreForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitBtn = event.target.querySelector('button[type="submit"]');
  const id = document.getElementById("coreId").value;
  const payload = {
    subject: document.getElementById("coreSubject").value,
    topic: document.getElementById("coreTopic").value.trim(),
    confidence: document.getElementById("coreConfidence").value,
    status: document.getElementById("coreStatus").value,
    notes: document.getElementById("coreNotes").value.trim()
  };
  if (!payload.topic) return;

  if (submitBtn) submitBtn.disabled = true;
  try {
    if (id) {
      await updateItem("coreTopics", id, payload);
      showToast("Concept updated.", "success");
    } else {
      await addItem("coreTopics", payload);
      showToast("Core CS concept added!", "success");
    }
    currentItems = await getCollection("coreTopics");
    closeModal("coreModal");
    renderCards();
  } catch (error) {
    showToast(error?.message || "Could not save concept.", "danger");
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

tabsEl.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-subj]");
  if (!btn) return;
  activeSubject = btn.getAttribute("data-subj");
  renderCards();
});

gridEl.addEventListener("change", async (event) => {
  const sel = event.target.closest("[data-status-id]");
  if (!sel) return;
  sel.disabled = true;
  try {
    await updateItem("coreTopics", sel.getAttribute("data-status-id"), { status: sel.value });
    currentItems = await getCollection("coreTopics");
    showToast(`Marked as "${sel.value}".`, "success");
    renderCards();
  } catch (error) {
    showToast(error?.message || "Could not update status.", "danger");
  } finally {
    sel.disabled = false;
  }
});

gridEl.addEventListener("click", async (event) => {
  const confBtn = event.target.closest("[data-cycle-conf]");
  if (confBtn) {
    const id = confBtn.getAttribute("data-cycle-conf");
    const item = currentItems.find((i) => i.id === id);
    if (!item) return;
    const order = ["Low", "Medium", "High"];
    const next = order[(order.indexOf(item.confidence) + 1) % order.length];
    try {
      await updateItem("coreTopics", id, { confidence: next });
      currentItems = await getCollection("coreTopics");
      showToast(`Confidence set to ${next}.`, "info");
      renderCards();
    } catch (error) {
      showToast(error?.message || "Could not update confidence.", "danger");
    }
    return;
  }

  const editBtn = event.target.closest("[data-edit]");
  if (editBtn) {
    const item = currentItems.find((i) => i.id === editBtn.getAttribute("data-edit"));
    if (item) openCoreModal(item);
    return;
  }

  const delBtn = event.target.closest("[data-delete]");
  if (delBtn) {
    const id = delBtn.getAttribute("data-delete");
    const item = currentItems.find((i) => i.id === id);
    const label = item?.topic ? `"${item.topic}"` : "this core CS concept";
    if (!window.confirm(`Delete ${label}?\n\nThis will permanently remove it from your account.`)) {
      return;
    }
    delBtn.disabled = true;
    try {
      await deleteItem("coreTopics", id);
      currentItems = await getCollection("coreTopics");
      showToast("Concept deleted.", "warning");
      renderCards();
    } catch (error) {
      delBtn.disabled = false;
      showToast(error?.message || "Could not delete concept.", "danger");
    }
  }
});

document.getElementById("loadCoreRoadmapBtn").addEventListener("click", async (event) => {
  const btn = event.currentTarget;
  if (btn) btn.disabled = true;
  try {
    const added = await loadStarterRoadmap();
    currentItems = await getCollection("coreTopics");
    showToast(added > 0 ? `Loaded ${added} starter roadmap items!` : "Starter roadmap already loaded.", added > 0 ? "success" : "info");
    renderCards();
  } catch (error) {
    showToast(error?.message || "Could not load starter roadmap.", "danger");
  } finally {
    if (btn) btn.disabled = false;
  }
});

document.getElementById("coreSearch").addEventListener("input", renderCards);
document.getElementById("coreConfidenceFilter").addEventListener("change", renderCards);

async function initCorePage() {
  try {
    const authUser = await requireAuth();
    const profile = await initUserSession(authUser);
    updateShellUser(profile);
    currentItems = await getCollection("coreTopics");
    renderCards();
  } catch (error) {
    showToast(error?.message || "Could not load core CS topics.", "danger");
  }
}

initCorePage();
