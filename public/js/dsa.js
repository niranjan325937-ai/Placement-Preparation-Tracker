/**
 * dsa.js
 * ------
 * Manages the DSA Tracker page:
 * - KPI counters (Solved, Easy, Medium, Hard)
 * - Pattern chip filters
 * - Search + Difficulty + Status filters
 * - Add / Edit / Delete problems via modal
 * - Inline status selector & revision star toggle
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
  safeUrl,
  openModal,
  closeModal,
  showToast,
  statusClass,
  difficultyBadge
} from "./ui.js";

initAppShell({
  pageId: "dsa",
  title: "DSA Tracker",
  subtitle: "Practice core coding patterns and track revision progress"
});

let selectedPattern = "All";
let currentItems = [];

const statsEl = document.getElementById("dsaStats");
const patternChipsEl = document.getElementById("patternChips");
const tableBody = document.getElementById("dsaTableBody");
const emptyEl = document.getElementById("dsaEmptyState");

function renderStats(items) {
  const done = items.filter((i) => i.status === "Done").length;
  const easyDone = items.filter((i) => i.difficulty === "Easy" && i.status === "Done").length;
  const medDone = items.filter((i) => i.difficulty === "Medium" && i.status === "Done").length;
  const hardDone = items.filter((i) => i.difficulty === "Hard" && i.status === "Done").length;
  const pct = items.length ? Math.round((done / items.length) * 100) : 0;

  statsEl.innerHTML = `
    <article class="stat-card">
      <div class="stat-top"><span class="stat-label">Total Solved</span><span class="stat-icon">${ICONS.code}</span></div>
      <div class="stat-value">${done} <span class="text-muted text-sm">/ ${items.length}</span></div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
    </article>
    <article class="stat-card">
      <div class="stat-top"><span class="stat-label">Easy Solved</span><span class="badge badge-success">Easy</span></div>
      <div class="stat-value">${easyDone}</div>
      <div class="stat-foot"><span>${items.filter((i) => i.difficulty === "Easy").length} total Easy</span></div>
    </article>
    <article class="stat-card">
      <div class="stat-top"><span class="stat-label">Medium Solved</span><span class="badge badge-warning">Medium</span></div>
      <div class="stat-value">${medDone}</div>
      <div class="stat-foot"><span>${items.filter((i) => i.difficulty === "Medium").length} total Medium</span></div>
    </article>
    <article class="stat-card">
      <div class="stat-top"><span class="stat-label">Hard Solved</span><span class="badge badge-danger">Hard</span></div>
      <div class="stat-value">${hardDone}</div>
      <div class="stat-foot"><span>${items.filter((i) => i.difficulty === "Hard").length} total Hard</span></div>
    </article>
  `;
}

function renderPatternChips(items) {
  const counts = {};
  items.forEach((item) => {
    counts[item.pattern] = (counts[item.pattern] || 0) + 1;
  });
  const patterns = ["All", ...Object.keys(counts).sort()];

  patternChipsEl.innerHTML = patterns
    .map((pat) => {
      const count = pat === "All" ? items.length : counts[pat];
      const active = selectedPattern === pat ? "active" : "";
      return `<button type="button" class="filter-chip ${active}" data-pattern="${escapeHtml(pat)}">${escapeHtml(pat)} (${count})</button>`;
    })
    .join("");
}

function renderTable() {
  const items = currentItems;
  renderStats(items);
  renderPatternChips(items);

  const query = document.getElementById("dsaSearch").value.trim().toLowerCase();
  const diff = document.getElementById("dsaDifficultyFilter").value;
  const status = document.getElementById("dsaStatusFilter").value;

  const filtered = items.filter((item) => {
    const matchPattern = selectedPattern === "All" || item.pattern === selectedPattern;
    const matchDiff = diff === "All" || item.difficulty === diff;
    const matchStatus =
      status === "All" ||
      (status === "Starred" ? Boolean(item.starred) : item.status === status);
    const matchQuery =
      !query ||
      item.title.toLowerCase().includes(query) ||
      (item.notes || "").toLowerCase().includes(query) ||
      (item.pattern || "").toLowerCase().includes(query);
    return matchPattern && matchDiff && matchStatus && matchQuery;
  });

  if (!filtered.length) {
    tableBody.innerHTML = "";
    emptyEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">${ICONS.code}</div>
        <h3>No matching problems found</h3>
        <p>Try clearing your filters, loading the Starter Roadmap, or adding a new DSA problem.</p>
      </div>`;
    return;
  }

  emptyEl.innerHTML = "";
  tableBody.innerHTML = filtered
    .map((item) => {
      const link = safeUrl(item.link);
      const titleHtml = link
        ? `<a href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer" class="problem-link">${escapeHtml(item.title)} ${ICONS.external}</a>`
        : `<span class="fw-600">${escapeHtml(item.title)}</span>`;

      return `
        <tr>
          <td>
            <button type="button" class="star-btn ${item.starred ? "active" : ""}" data-star="${escapeHtml(item.id)}" aria-label="Toggle revision star">
              ${item.starred ? ICONS.starFilled : ICONS.star}
            </button>
          </td>
          <td>
            <div>${titleHtml}</div>
            ${item.notes ? `<div class="text-xs text-muted" style="margin-top:2px;">${escapeHtml(item.notes)}</div>` : ""}
          </td>
          <td><span class="badge badge-neutral">${escapeHtml(item.pattern)}</span></td>
          <td><span class="badge ${difficultyBadge(item.difficulty)}">${escapeHtml(item.difficulty)}</span></td>
          <td>
            <select class="status-select ${statusClass(item.status)}" data-status-id="${escapeHtml(item.id)}" aria-label="Status for ${escapeHtml(item.title)}">
              <option value="Not Started" ${item.status === "Not Started" ? "selected" : ""}>Not Started</option>
              <option value="In Progress" ${item.status === "In Progress" ? "selected" : ""}>In Progress</option>
              <option value="Done" ${item.status === "Done" ? "selected" : ""}>Done</option>
            </select>
          </td>
          <td style="text-align:right;">
            <div class="row-actions" style="justify-content:flex-end;">
              <button type="button" class="icon-btn sm" data-edit="${escapeHtml(item.id)}" aria-label="Edit">${ICONS.edit}</button>
              <button type="button" class="icon-btn sm danger" data-delete="${escapeHtml(item.id)}" aria-label="Delete">${ICONS.trash}</button>
            </div>
          </td>
        </tr>`;
    })
    .join("");
}

function openProblemModal(item = null) {
  document.getElementById("dsaModalTitle").textContent = item ? "Edit DSA Problem" : "Add DSA Problem";
  document.getElementById("dsaId").value = item?.id || "";
  document.getElementById("dsaTitle").value = item?.title || "";
  document.getElementById("dsaPattern").value = item?.pattern || "Arrays & Hashing";
  document.getElementById("dsaDifficulty").value = item?.difficulty || "Medium";
  document.getElementById("dsaStatus").value = item?.status || "Not Started";
  document.getElementById("dsaPlatform").value = item?.platform || "LeetCode";
  document.getElementById("dsaLink").value = item?.link || "";
  document.getElementById("dsaNotes").value = item?.notes || "";
  openModal("dsaModal");
}

document.getElementById("openDsaModalBtn").addEventListener("click", () => openProblemModal());

document.getElementById("dsaForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitBtn = event.target.querySelector('button[type="submit"]');
  const id = document.getElementById("dsaId").value;
  const payload = {
    title: document.getElementById("dsaTitle").value.trim(),
    pattern: document.getElementById("dsaPattern").value,
    difficulty: document.getElementById("dsaDifficulty").value,
    status: document.getElementById("dsaStatus").value,
    platform: document.getElementById("dsaPlatform").value.trim() || "LeetCode",
    link: document.getElementById("dsaLink").value.trim(),
    notes: document.getElementById("dsaNotes").value.trim()
  };
  if (!payload.title) return;

  if (submitBtn) submitBtn.disabled = true;
  try {
    if (id) {
      await updateItem("dsaItems", id, payload);
      showToast("Problem updated.", "success");
    } else {
      await addItem("dsaItems", { ...payload, starred: false });
      showToast("New DSA problem added!", "success");
    }
    currentItems = await getCollection("dsaItems");
    closeModal("dsaModal");
    renderTable();
  } catch (error) {
    showToast(error?.message || "Could not save problem.", "danger");
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

patternChipsEl.addEventListener("click", (event) => {
  const chip = event.target.closest("[data-pattern]");
  if (!chip) return;
  selectedPattern = chip.getAttribute("data-pattern");
  renderTable();
});

tableBody.addEventListener("change", async (event) => {
  const sel = event.target.closest("[data-status-id]");
  if (!sel) return;
  const id = sel.getAttribute("data-status-id");
  sel.disabled = true;
  try {
    await updateItem("dsaItems", id, { status: sel.value });
    currentItems = await getCollection("dsaItems");
    showToast(`Marked as "${sel.value}".`, "success");
    renderTable();
  } catch (error) {
    showToast(error?.message || "Could not update status.", "danger");
  } finally {
    sel.disabled = false;
  }
});

tableBody.addEventListener("click", async (event) => {
  const starBtn = event.target.closest("[data-star]");
  if (starBtn) {
    const id = starBtn.getAttribute("data-star");
    const item = currentItems.find((i) => i.id === id);
    if (item) {
      try {
        await updateItem("dsaItems", id, { starred: !item.starred });
        currentItems = await getCollection("dsaItems");
        showToast(item.starred ? "Removed from revision list." : "Starred for revision!", "info");
        renderTable();
      } catch (error) {
        showToast(error?.message || "Could not update star.", "danger");
      }
    }
    return;
  }

  const editBtn = event.target.closest("[data-edit]");
  if (editBtn) {
    const item = currentItems.find((i) => i.id === editBtn.getAttribute("data-edit"));
    if (item) openProblemModal(item);
    return;
  }

  const delBtn = event.target.closest("[data-delete]");
  if (delBtn) {
    const id = delBtn.getAttribute("data-delete");
    const item = currentItems.find((i) => i.id === id);
    const label = item?.title ? `"${item.title}"` : "this DSA problem";
    if (!window.confirm(`Delete ${label}?\n\nThis will permanently remove it from your account.`)) {
      return;
    }
    delBtn.disabled = true;
    try {
      await deleteItem("dsaItems", id);
      currentItems = await getCollection("dsaItems");
      showToast("Problem deleted.", "warning");
      renderTable();
    } catch (error) {
      delBtn.disabled = false;
      showToast(error?.message || "Could not delete problem.", "danger");
    }
  }
});

document.getElementById("loadDsaRoadmapBtn").addEventListener("click", async (event) => {
  const btn = event.currentTarget;
  if (btn) btn.disabled = true;
  try {
    const added = await loadStarterRoadmap();
    currentItems = await getCollection("dsaItems");
    showToast(added > 0 ? `Loaded ${added} starter roadmap items!` : "Starter roadmap already loaded.", added > 0 ? "success" : "info");
    renderTable();
  } catch (error) {
    showToast(error?.message || "Could not load starter roadmap.", "danger");
  } finally {
    if (btn) btn.disabled = false;
  }
});

["dsaSearch", "dsaDifficultyFilter", "dsaStatusFilter"].forEach((id) => {
  document.getElementById(id).addEventListener("input", renderTable);
  document.getElementById(id).addEventListener("change", renderTable);
});

async function initDsaPage() {
  try {
    const authUser = await requireAuth();
    const profile = await initUserSession(authUser);
    updateShellUser(profile);
    currentItems = await getCollection("dsaItems");
    renderTable();
  } catch (error) {
    showToast(error?.message || "Could not load DSA items.", "danger");
  }
}

initDsaPage();
