/**
 * interview.js
 * ------------
 * Interview Preparation Hub:
 * - HR Questions, Technical Q&A, and Mock Interview Logs
 * - Expandable accordion cards showing tips & draft answers
 * - Inline quick-save for personal answers and confidence status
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
  pageId: "interview",
  title: "Interview Preparation",
  subtitle: "HR questions, technical explanations & mock interview logs"
});

const TYPES = ["All", "HR", "Technical", "Mock"];
let activeType = "All";
let currentItems = [];
const openCardIds = new Set();

const statsEl = document.getElementById("interviewStats");
const tabsEl = document.getElementById("interviewTabs");
const listEl = document.getElementById("interviewList");
const emptyEl = document.getElementById("interviewEmptyState");
const typeSelect = document.getElementById("intType");
const scoreGroup = document.getElementById("scoreGroup");

typeSelect.addEventListener("change", () => {
  scoreGroup.style.display = typeSelect.value === "Mock" ? "flex" : "none";
});

function renderStats(items) {
  const confident = items.filter((i) => i.status === "Confident").length;
  const practiced = items.filter((i) => i.status === "Practiced").length;
  const mocks = items.filter((i) => i.type === "Mock").length;
  const readyPct = items.length ? Math.round(((confident + practiced) / items.length) * 100) : 0;

  statsEl.innerHTML = `
    <article class="stat-card">
      <div class="stat-top"><span class="stat-label">Preparedness</span><span class="stat-icon success">${ICONS.mic}</span></div>
      <div class="stat-value">${readyPct}%</div>
      <div class="progress-track"><div class="progress-fill success" style="width:${readyPct}%"></div></div>
      <div class="stat-foot"><span>${confident} confident &bull; ${practiced} practiced</span></div>
    </article>
    <article class="stat-card">
      <div class="stat-top"><span class="stat-label">Q&amp;A Bank</span><span class="stat-icon">${ICONS.book}</span></div>
      <div class="stat-value">${items.filter((i) => i.type !== "Mock").length}</div>
      <div class="stat-foot"><span>${items.filter((i) => i.type === "HR").length} HR &bull; ${items.filter((i) => i.type === "Technical").length} Tech</span></div>
    </article>
    <article class="stat-card">
      <div class="stat-top"><span class="stat-label">Mock Interviews Logged</span><span class="stat-icon accent">${ICONS.sparkles}</span></div>
      <div class="stat-value">${mocks}</div>
      <div class="stat-foot"><span>Log feedback after every mock</span></div>
    </article>
  `;
}

function renderTabs(items) {
  tabsEl.innerHTML = TYPES.map((type) => {
    const count = type === "All" ? items.length : items.filter((i) => i.type === type).length;
    return `<button type="button" class="tab-btn ${activeType === type ? "active" : ""}" data-type="${type}">
      ${type} <span class="tab-count">${count}</span>
    </button>`;
  }).join("");
}

function typeBadge(type) {
  if (type === "HR") return "badge-primary";
  if (type === "Technical") return "badge-info";
  return "badge-success";
}

function renderList() {
  const items = currentItems;
  renderStats(items);
  renderTabs(items);

  const query = document.getElementById("intSearch").value.trim().toLowerCase();
  const status = document.getElementById("intStatusFilter").value;

  const filtered = items.filter((item) => {
    const matchType = activeType === "All" || item.type === activeType;
    const matchStatus = status === "All" || item.status === status;
    const matchQuery =
      !query ||
      item.question.toLowerCase().includes(query) ||
      (item.company || "").toLowerCase().includes(query) ||
      (item.answer || "").toLowerCase().includes(query);
    return matchType && matchStatus && matchQuery;
  });

  if (!filtered.length) {
    listEl.innerHTML = "";
    emptyEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">${ICONS.mic}</div>
        <h3>No interview items found</h3>
        <p>Load the Starter HR &amp; Tech Q&amp;A or add your own mock interview log.</p>
      </div>`;
    return;
  }

  emptyEl.innerHTML = "";
  listEl.innerHTML = filtered
    .map((item) => {
      const isOpen = openCardIds.has(item.id);
      return `
        <article class="qa-card ${isOpen ? "open" : ""}" data-card-id="${escapeHtml(item.id)}">
          <button type="button" class="qa-trigger" data-toggle-card="${escapeHtml(item.id)}" aria-expanded="${isOpen}">
            <div class="qa-question-wrap">
              <div class="qa-question">${escapeHtml(item.question)}</div>
              <div class="qa-meta">
                <span class="badge ${typeBadge(item.type)}">${escapeHtml(item.type)}</span>
                <span class="badge badge-neutral">${escapeHtml(item.company || "General")}</span>
                ${item.score ? `<span class="badge badge-success">Score: ${escapeHtml(item.score)}</span>` : ""}
                <span class="badge ${item.status === "Confident" ? "badge-success" : item.status === "Practiced" ? "badge-warning" : "badge-neutral"}">${escapeHtml(item.status)}</span>
              </div>
            </div>
            <span class="qa-chevron">${ICONS.chevronDown}</span>
          </button>

          <div class="qa-body">
            ${item.tip ? `<div class="qa-tip"><strong>Tip:</strong> ${escapeHtml(item.tip)}</div>` : ""}

            <div class="form-group" style="margin-top:0.85rem;">
              <label class="form-label" for="ans-${escapeHtml(item.id)}">${item.type === "Mock" ? "Feedback & Action Items" : "Your Personal Answer"}</label>
              <textarea id="ans-${escapeHtml(item.id)}" class="form-control" placeholder="Write key talking points you want to remember...">${escapeHtml(item.answer || "")}</textarea>
            </div>

            <div class="qa-body-actions">
              <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;">
                <select class="status-select ${statusClass(item.status)}" data-status-id="${escapeHtml(item.id)}" aria-label="Confidence status">
                  <option value="Not Started" ${item.status === "Not Started" ? "selected" : ""}>Not Started</option>
                  <option value="Practiced" ${item.status === "Practiced" ? "selected" : ""}>Practiced</option>
                  <option value="Confident" ${item.status === "Confident" ? "selected" : ""}>Confident</option>
                </select>
                <button type="button" class="btn btn-primary btn-sm" data-save-ans="${escapeHtml(item.id)}">Save Answer</button>
              </div>
              <div class="row-actions">
                <button type="button" class="icon-btn sm" data-edit="${escapeHtml(item.id)}" aria-label="Edit">${ICONS.edit}</button>
                <button type="button" class="icon-btn sm danger" data-delete="${escapeHtml(item.id)}" aria-label="Delete">${ICONS.trash}</button>
              </div>
            </div>
          </div>
        </article>`;
    })
    .join("");
}

function openIntModal(item = null) {
  document.getElementById("intModalTitle").textContent = item ? "Edit Interview Entry" : "Add Interview Entry";
  document.getElementById("intId").value = item?.id || "";
  const typeVal = item?.type || (activeType === "All" ? "HR" : activeType);
  typeSelect.value = typeVal;
  scoreGroup.style.display = typeVal === "Mock" ? "flex" : "none";
  document.getElementById("intStatus").value = item?.status || "Not Started";
  document.getElementById("intQuestion").value = item?.question || "";
  document.getElementById("intCompany").value = item?.company || "General";
  document.getElementById("intScore").value = item?.score || "";
  document.getElementById("intTip").value = item?.tip || "";
  document.getElementById("intAnswer").value = item?.answer || "";
  openModal("intModal");
}

document.getElementById("openIntModalBtn").addEventListener("click", () => openIntModal());

document.getElementById("intForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const submitBtn = event.target.querySelector('button[type="submit"]');
  const id = document.getElementById("intId").value;
  const payload = {
    type: typeSelect.value,
    status: document.getElementById("intStatus").value,
    question: document.getElementById("intQuestion").value.trim(),
    company: document.getElementById("intCompany").value.trim() || "General",
    score: typeSelect.value === "Mock" ? document.getElementById("intScore").value.trim() : "",
    tip: document.getElementById("intTip").value.trim(),
    answer: document.getElementById("intAnswer").value.trim()
  };
  if (!payload.question) return;

  if (submitBtn) submitBtn.disabled = true;
  try {
    if (id) {
      await updateItem("interviewItems", id, payload);
      showToast("Entry updated.", "success");
    } else {
      const created = await addItem("interviewItems", payload);
      openCardIds.add(created.id);
      showToast("Interview entry added!", "success");
    }
    currentItems = await getCollection("interviewItems");
    closeModal("intModal");
    renderList();
  } catch (error) {
    showToast(error?.message || "Could not save interview entry.", "danger");
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

tabsEl.addEventListener("click", (event) => {
  const btn = event.target.closest("[data-type]");
  if (!btn) return;
  activeType = btn.getAttribute("data-type");
  renderList();
});

listEl.addEventListener("change", async (event) => {
  const sel = event.target.closest("[data-status-id]");
  if (!sel) return;
  sel.disabled = true;
  try {
    await updateItem("interviewItems", sel.getAttribute("data-status-id"), { status: sel.value });
    currentItems = await getCollection("interviewItems");
    showToast(`Marked as "${sel.value}".`, "success");
    renderList();
  } catch (error) {
    showToast(error?.message || "Could not update status.", "danger");
  } finally {
    sel.disabled = false;
  }
});

listEl.addEventListener("click", async (event) => {
  const toggleBtn = event.target.closest("[data-toggle-card]");
  if (toggleBtn) {
    const id = toggleBtn.getAttribute("data-toggle-card");
    if (openCardIds.has(id)) openCardIds.delete(id);
    else openCardIds.add(id);
    const card = listEl.querySelector(`[data-card-id="${id}"]`);
    card?.classList.toggle("open");
    toggleBtn.setAttribute("aria-expanded", String(openCardIds.has(id)));
    return;
  }

  const saveBtn = event.target.closest("[data-save-ans]");
  if (saveBtn) {
    const id = saveBtn.getAttribute("data-save-ans");
    const textarea = document.getElementById(`ans-${id}`);
    saveBtn.disabled = true;
    try {
      await updateItem("interviewItems", id, { answer: textarea ? textarea.value.trim() : "" });
      currentItems = await getCollection("interviewItems");
      showToast("Answer saved!", "success");
    } catch (error) {
      showToast(error?.message || "Could not save answer.", "danger");
    } finally {
      saveBtn.disabled = false;
    }
    return;
  }

  const editBtn = event.target.closest("[data-edit]");
  if (editBtn) {
    const item = currentItems.find((i) => i.id === editBtn.getAttribute("data-edit"));
    if (item) openIntModal(item);
    return;
  }

  const delBtn = event.target.closest("[data-delete]");
  if (delBtn) {
    const id = delBtn.getAttribute("data-delete");
    const item = currentItems.find((i) => i.id === id);
    const label = item?.question ? `"${item.question}"` : "this interview entry";
    if (!window.confirm(`Delete ${label}?\n\nThis will permanently remove it from your account.`)) {
      return;
    }
    delBtn.disabled = true;
    try {
      await deleteItem("interviewItems", id);
      openCardIds.delete(id);
      currentItems = await getCollection("interviewItems");
      showToast("Entry deleted.", "warning");
      renderList();
    } catch (error) {
      delBtn.disabled = false;
      showToast(error?.message || "Could not delete entry.", "danger");
    }
  }
});

document.getElementById("loadIntRoadmapBtn").addEventListener("click", async (event) => {
  const btn = event.currentTarget;
  if (btn) btn.disabled = true;
  try {
    const added = await loadStarterRoadmap();
    currentItems = await getCollection("interviewItems");
    showToast(added > 0 ? `Loaded ${added} starter roadmap items!` : "Starter roadmap already loaded.", added > 0 ? "success" : "info");
    renderList();
  } catch (error) {
    showToast(error?.message || "Could not load starter roadmap.", "danger");
  } finally {
    if (btn) btn.disabled = false;
  }
});

document.getElementById("intSearch").addEventListener("input", renderList);
document.getElementById("intStatusFilter").addEventListener("change", renderList);

async function initInterviewPage() {
  try {
    const authUser = await requireAuth();
    const profile = await initUserSession(authUser);
    updateShellUser(profile);
    currentItems = await getCollection("interviewItems");
    renderList();
  } catch (error) {
    showToast(error?.message || "Could not load interview prep items.", "danger");
  }
}

initInterviewPage();
