/**
 * aptitude.js
 * -----------
 * Manages Quantitative, Logical Reasoning, and Verbal Ability preparation.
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
  pageId: "aptitude",
  title: "Aptitude Tracker",
  subtitle: "Quantitative, Logical Reasoning & Verbal Ability practice"
});

const CATEGORIES = ["All", "Quantitative", "Logical", "Verbal"];
let activeCategory = "All";
let currentItems = [];

const summaryEl = document.getElementById("aptSummaryGrid");
const tabsEl = document.getElementById("aptTabs");
const gridEl = document.getElementById("aptCardsGrid");
const emptyEl = document.getElementById("aptEmptyState");

function renderSummary(items) {
  const styles = {
    Quantitative: { icon: "info", fill: "info", label: "Quantitative Aptitude" },
    Logical: { icon: "accent", fill: "accent", label: "Logical Reasoning" },
    Verbal: { icon: "success", fill: "success", label: "Verbal Ability" }
  };

  summaryEl.innerHTML = ["Quantitative", "Logical", "Verbal"]
    .map((cat) => {
      const subset = items.filter((i) => i.category === cat);
      const done = subset.filter((i) => i.status === "Done").length;
      const pct = subset.length ? Math.round((done / subset.length) * 100) : 0;
      const attempted = subset.filter((i) => Number(i.accuracy) > 0);
      const avgAcc = attempted.length
        ? Math.round(attempted.reduce((s, i) => s + Number(i.accuracy), 0) / attempted.length)
        : 0;
      const cfg = styles[cat];
      return `
        <article class="stat-card">
          <div class="stat-top">
            <span class="stat-label">${cfg.label}</span>
            <span class="stat-icon ${cfg.icon}">${ICONS.calculator}</span>
          </div>
          <div class="stat-value">${pct}% <span class="text-muted text-sm">${done}/${subset.length}</span></div>
          <div class="progress-track"><div class="progress-fill ${cfg.fill}" style="width:${pct}%"></div></div>
          <div class="stat-foot">
            <span>Avg accuracy: <strong>${avgAcc}%</strong></span>
            <span>${subset.reduce((s, i) => s + (Number(i.questionsSolved) || 0), 0)} solved</span>
          </div>
        </article>`;
    })
    .join("");
}

function renderTabs(items) {
  tabsEl.innerHTML = CATEGORIES.map((cat) => {
    const count = cat === "All" ? items.length : items.filter((i) => i.category === cat).length;
    return `<button type="button" class="tab-btn ${activeCategory === cat ? "active" : ""}" data-cat="${cat}">
      ${cat} <span class="tab-count">${count}</span>
    </button>`;
  }).join("");
}

function renderCards() {
  const items = currentItems;
  renderSummary(items);
  renderTabs(items);

  const query = document.getElementById("aptSearch").value.trim().toLowerCase();
  const status = document.getElementById("aptStatusFilter").value;

  const filtered = items.filter((item) => {
    const matchCat = activeCategory === "All" || item.category === activeCategory;
    const matchStatus = status === "All" || item.status === status;
    const matchQuery =
      !query ||
      item.title.toLowerCase().includes(query) ||
      (item.notes || "").toLowerCase().includes(query);
    return matchCat && matchStatus && matchQuery;
  });

  if (!filtered.length) {
    gridEl.innerHTML = "";
    emptyEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">${ICONS.calculator}</div>
        <h3>No aptitude topics found</h3>
        <p>Add a new practice topic or adjust your category filter.</p>
      </div>`;
    return;
  }

  emptyEl.innerHTML = "";
  gridEl.innerHTML = filtered
    .map((item) => {
      const acc = Math.max(0, Math.min(100, Number(item.accuracy) || 0));
      const fillClass = acc >= 80 ? "success" : acc >= 60 ? "warning" : "danger";
      return `
        <article class="topic-card">
          <div class="topic-card-head">
            <div>
              <span class="badge badge-primary" style="margin-bottom:0.45rem;">${escapeHtml(item.category)}</span>
              <h3>${escapeHtml(item.title)}</h3>
            </div>
            <div class="row-actions">
              <button type="button" class="icon-btn sm" data-edit="${escapeHtml(item.id)}" aria-label="Edit">${ICONS.edit}</button>
              <button type="button" class="icon-btn sm danger" data-delete="${escapeHtml(item.id)}" aria-label="Delete">${ICONS.trash}</button>
            </div>
          </div>

          <div>
            <div class="bar-meta" style="margin-bottom:0.3rem;">
              <span>Accuracy</span>
              <strong class="text-sm">${acc}% (${Number(item.questionsSolved) || 0} Qs)</strong>
            </div>
            <div class="progress-track"><div class="progress-fill ${fillClass}" style="width:${acc}%"></div></div>
          </div>

          ${item.notes ? `<div class="topic-notes">${escapeHtml(item.notes)}</div>` : ""}

          <div class="topic-card-foot">
            <select class="status-select ${statusClass(item.status)}" data-status-id="${escapeHtml(item.id)}" aria-label="Status">
              <option value="Not Started" ${item.status === "Not Started" ? "selected" : ""}>Not Started</option>
              <option value="In Progress" ${item.status === "In Progress" ? "selected" : ""}>In Progress</option>
              <option value="Done" ${item.status === "Done" ? "selected" : ""}>Done</option>
            </select>
            <span class="text-xs text-muted">${acc >= 80 ? "OA Ready" : acc > 0 ? "Keep drilling" : "Not attempted"}</span>
          </div>
        </article>`;
    })
    .join("");
}

function openAptModal(item = null) {
  document.getElementById("aptModalTitle").textContent = item ? "Edit Aptitude Topic" : "Add Aptitude Topic";
  document.getElementById("aptId").value = item?.id || "";
  document.getElementById("aptTitle").value = item?.title || "";
  document.getElementById("aptCategory").value = item?.category || (activeCategory === "All" ? "Quantitative" : activeCategory);
  document.getElementById("aptStatus").value = item?.status || "Not Started";
  document.getElementById("aptAccuracy").value = item?.accuracy ?? 0;
  document.getElementById("aptSolved").value = item?.questionsSolved ?? 0;
  document.getElementById("aptNotes").value = item?.notes || "";
  openModal("aptModal");
}

document.getElementById("openAptModalBtn").addEventListener("click", () => openAptModal());

document.getElementById("aptForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitBtn = event.target.querySelector('button[type="submit"]');
  const id = document.getElementById("aptId").value;
  const payload = {
    title: document.getElementById("aptTitle").value.trim(),
    category: document.getElementById("aptCategory").value,
    status: document.getElementById("aptStatus").value,
    accuracy: Math.max(0, Math.min(100, Number(document.getElementById("aptAccuracy").value) || 0)),
    questionsSolved: Math.max(0, Number(document.getElementById("aptSolved").value) || 0),
    notes: document.getElementById("aptNotes").value.trim()
  };
  if (!payload.title) return;

  if (submitBtn) submitBtn.disabled = true;
  try {
    if (id) {
      await updateItem("aptitudeItems", id, payload);
      showToast("Aptitude topic updated.", "success");
    } else {
      await addItem("aptitudeItems", payload);
      showToast("Aptitude topic added!", "success");
    }
    currentItems = await getCollection("aptitudeItems");
    closeModal("aptModal");
    renderCards();
  } catch (error) {
    showToast(error?.message || "Could not save aptitude topic.", "danger");
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

tabsEl.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-cat]");
  if (!btn) return;
  activeCategory = btn.getAttribute("data-cat");
  renderCards();
});

gridEl.addEventListener("change", async (event) => {
  const sel = event.target.closest("[data-status-id]");
  if (!sel) return;
  sel.disabled = true;
  try {
    await updateItem("aptitudeItems", sel.getAttribute("data-status-id"), { status: sel.value });
    currentItems = await getCollection("aptitudeItems");
    showToast(`Status updated to "${sel.value}".`, "success");
    renderCards();
  } catch (error) {
    showToast(error?.message || "Could not update status.", "danger");
  } finally {
    sel.disabled = false;
  }
});

gridEl.addEventListener("click", async (event) => {
  const editBtn = event.target.closest("[data-edit]");
  if (editBtn) {
    const item = currentItems.find((i) => i.id === editBtn.getAttribute("data-edit"));
    if (item) openAptModal(item);
    return;
  }
  const delBtn = event.target.closest("[data-delete]");
  if (delBtn) {
    const id = delBtn.getAttribute("data-delete");
    const item = currentItems.find((i) => i.id === id);
    const label = item?.title ? `"${item.title}"` : "this aptitude topic";
    if (!window.confirm(`Delete ${label}?\n\nThis will permanently remove it from your account.`)) {
      return;
    }
    delBtn.disabled = true;
    try {
      await deleteItem("aptitudeItems", id);
      currentItems = await getCollection("aptitudeItems");
      showToast("Topic removed.", "warning");
      renderCards();
    } catch (error) {
      delBtn.disabled = false;
      showToast(error?.message || "Could not delete topic.", "danger");
    }
  }
});

document.getElementById("loadAptRoadmapBtn").addEventListener("click", async (event) => {
  const btn = event.currentTarget;
  if (btn) btn.disabled = true;
  try {
    const added = await loadStarterRoadmap();
    currentItems = await getCollection("aptitudeItems");
    showToast(added > 0 ? `Loaded ${added} starter roadmap items!` : "Starter roadmap already loaded.", added > 0 ? "success" : "info");
    renderCards();
  } catch (error) {
    showToast(error?.message || "Could not load starter roadmap.", "danger");
  } finally {
    if (btn) btn.disabled = false;
  }
});

document.getElementById("aptSearch").addEventListener("input", renderCards);
document.getElementById("aptStatusFilter").addEventListener("change", renderCards);

async function initAptitudePage() {
  try {
    const authUser = await requireAuth();
    const profile = await initUserSession(authUser);
    updateShellUser(profile);
    currentItems = await getCollection("aptitudeItems");
    renderCards();
  } catch (error) {
    showToast(error?.message || "Could not load aptitude topics.", "danger");
  }
}

initAptitudePage();
