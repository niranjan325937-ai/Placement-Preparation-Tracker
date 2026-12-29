/**
 * dashboard.js
 * ------------
 * Powers the main Student Dashboard:
 * - Calculates live KPIs across all modules
 * - Renders pure-SVG Donut, Horizontal Bar, and Weekly Bar charts
 * - Allows checking off Today's Tasks right from the dashboard
 * - Supports one-click "Load Starter Roadmap" and "Reset Sample Data"
 */

import {
  getData,
  getUser,
  getEffectiveStreak,
  initUserSession,
  updateItem,
  loadStarterRoadmap,
  resetDemoData
} from "./store.js";
import { requireAuth } from "./auth.js";
import { getRelativeDate } from "../data/sample-data.js";
import {
  initAppShell,
  updateShellUser,
  setPageHeader,
  ICONS,
  escapeHtml,
  showToast,
  difficultyBadge,
  priorityBadge
} from "./ui.js";
import {
  renderDonutChart,
  renderHorizontalBars,
  renderWeeklyBarChart
} from "./charts.js";

initAppShell({
  pageId: "dashboard",
  title: "Welcome back",
  subtitle: "Loading your placement workspace...",
  actionsHtml: `<a href="tasks.html" class="btn btn-primary btn-sm hide-xs">${ICONS.plus}<span>Add Task</span></a>`
});

let currentUser = null;
let currentData = null;

function countDone(items = [], doneValues = ["Done"]) {
  return items.filter((item) => doneValues.includes(item.status)).length;
}

async function renderDashboard({ forceRefresh = false } = {}) {
  const [data, user] = await Promise.all([
    getData({ forceRefresh }),
    getUser()
  ]);
  currentData = data;
  currentUser = user;
  updateShellUser(user);
  setPageHeader(
    `Welcome back, ${String(user.name || "Student").split(" ")[0]}`,
    `${user.branch || "Student"} • Target: ${user.targetRole || "Software Engineer"}`
  );

  const dsa = data.dsaItems || [];
  const apt = data.aptitudeItems || [];
  const core = data.coreTopics || [];
  const tasks = data.dailyTasks || [];
  const interview = data.interviewItems || [];
  const weekly = data.weeklyActivity || [];

  const dsaDone = countDone(dsa, ["Done"]);
  const aptDone = countDone(apt, ["Done"]);
  const coreDone = countDone(core, ["Done"]);
  const intDone = countDone(interview, ["Confident", "Practiced"]);

  const totalItems = dsa.length + apt.length + core.length + interview.length;
  const totalDone = dsaDone + aptDone + coreDone + intDone;
  const overallPct = totalItems ? Math.round((totalDone / totalItems) * 100) : 0;

  // Average aptitude accuracy across attempted items
  const attemptedApt = apt.filter((a) => Number(a.accuracy) > 0);
  const avgAccuracy = attemptedApt.length
    ? Math.round(
        attemptedApt.reduce((sum, a) => sum + Number(a.accuracy), 0) /
          attemptedApt.length
      )
    : 0;

  const today = getRelativeDate(0);
  const todayTasks = tasks.filter((t) => t.dueDate === today);
  const todayDone = todayTasks.filter((t) => t.completed).length;

  // KPI Stat Cards
  const kpiGrid = document.getElementById("kpiGrid");
  if (kpiGrid) {
    kpiGrid.innerHTML = `
      <article class="stat-card">
        <div class="stat-top">
          <span class="stat-label">Overall Readiness</span>
          <span class="stat-icon">${ICONS.target}</span>
        </div>
        <div class="stat-value">${overallPct}%</div>
        <div class="stat-foot">
          <span>${totalDone} of ${totalItems} milestones</span>
          <span class="text-primary-accent fw-600">${overallPct >= 70 ? "Strong" : "Growing"}</span>
        </div>
      </article>

      <article class="stat-card">
        <div class="stat-top">
          <span class="stat-label">DSA Problems Solved</span>
          <span class="stat-icon success">${ICONS.code}</span>
        </div>
        <div class="stat-value">${dsaDone} <span class="text-muted text-sm">/ ${dsa.length}</span></div>
        <div class="stat-foot">
          <span>${dsa.filter((p) => p.starred).length} starred for revision</span>
          <a href="dsa.html" class="fw-600">Track &rarr;</a>
        </div>
      </article>

      <article class="stat-card">
        <div class="stat-top">
          <span class="stat-label">Aptitude Accuracy</span>
          <span class="stat-icon info">${ICONS.calculator}</span>
        </div>
        <div class="stat-value">${avgAccuracy}%</div>
        <div class="stat-foot">
          <span>${aptDone}/${apt.length} topics completed</span>
          <a href="aptitude.html" class="fw-600">Drill &rarr;</a>
        </div>
      </article>

      <article class="stat-card">
        <div class="stat-top">
          <span class="stat-label">Today's Tasks</span>
          <span class="stat-icon warning">${ICONS.flame}</span>
        </div>
        <div class="stat-value">${todayDone} <span class="text-muted text-sm">/ ${todayTasks.length}</span></div>
        <div class="stat-foot">
          <span>${getEffectiveStreak(user)}-day study streak</span>
          <a href="tasks.html" class="fw-600">Plan &rarr;</a>
        </div>
      </article>
    `;
  }

  // Readiness Badge
  const readinessBadge = document.getElementById("readinessBadge");
  if (readinessBadge) {
    if (overallPct >= 75) {
      readinessBadge.textContent = "Interview Ready";
      readinessBadge.className = "badge badge-success";
    } else if (overallPct >= 45) {
      readinessBadge.textContent = "On Track";
      readinessBadge.className = "badge badge-primary";
    } else {
      readinessBadge.textContent = "Getting Started";
      readinessBadge.className = "badge badge-warning";
    }
  }

  // Overall Donut Chart
  renderDonutChart(
    document.getElementById("overallDonut"),
    overallPct,
    "Complete",
    [
      { label: "DSA Problems", value: `${dsaDone}/${dsa.length}`, color: "var(--color-primary)" },
      { label: "Aptitude Topics", value: `${aptDone}/${apt.length}`, color: "var(--color-accent)" },
      { label: "Core CS Subjects", value: `${coreDone}/${core.length}`, color: "var(--color-warning)" },
      { label: "Interview Prep", value: `${intDone}/${interview.length}`, color: "var(--color-success)" }
    ]
  );

  // Weekly Study Bar Chart
  const totalHours = weekly.reduce((sum, item) => sum + (Number(item.hours) || 0), 0);
  const weeklyBadge = document.getElementById("weeklyTotalBadge");
  if (weeklyBadge) weeklyBadge.textContent = `${totalHours.toFixed(1)}h total`;
  renderWeeklyBarChart(document.getElementById("weeklyChart"), weekly);

  // Subject Mastery Bars
  const subjects = ["DBMS", "OS", "CN", "OOP"];
  const subjectRows = [
    { label: "DSA Patterns", completed: dsaDone, total: dsa.length, colorClass: "" },
    { label: "Aptitude (Quant, Logical, Verbal)", completed: aptDone, total: apt.length, colorClass: "accent" },
    ...subjects.map((subj) => {
      const subset = core.filter((c) => c.subject === subj);
      return {
        label: `Core CS — ${subj}`,
        completed: countDone(subset, ["Done"]),
        total: subset.length,
        colorClass: "info"
      };
    }),
    { label: "Interview Q&A (Practiced/Confident)", completed: intDone, total: interview.length, colorClass: "success" }
  ];
  renderHorizontalBars(document.getElementById("subjectBars"), subjectRows);

  // Today's Tasks Widget
  const tasksEl = document.getElementById("todayTasksList");
  if (tasksEl) {
    if (!todayTasks.length) {
      tasksEl.innerHTML = `<div class="empty-state"><p>No tasks scheduled for today.</p><a href="tasks.html" class="btn btn-soft btn-sm">Add Daily Task</a></div>`;
    } else {
      tasksEl.innerHTML = todayTasks
        .map(
          (task) => `
          <div class="list-row">
            <button
              type="button"
              class="check-btn ${task.completed ? "checked" : ""}"
              data-toggle-task="${escapeHtml(task.id)}"
              aria-label="Toggle task completion"
            >${ICONS.check}</button>
            <div class="list-row-body">
              <div class="list-row-title ${task.completed ? "completed" : ""}">${escapeHtml(task.title)}</div>
              <div class="list-row-meta">
                <span class="badge badge-neutral">${escapeHtml(task.category)}</span>
                <span class="badge ${priorityBadge(task.priority)}">${escapeHtml(task.priority)}</span>
              </div>
            </div>
          </div>`
        )
        .join("");
    }
  }

  // DSA Revision Spotlight
  const dsaSpotEl = document.getElementById("dsaSpotlightList");
  if (dsaSpotEl) {
    const spotlight = dsa
      .filter((p) => p.starred || p.status === "In Progress")
      .slice(0, 4);
    if (!spotlight.length) {
      dsaSpotEl.innerHTML = `<p class="text-sm text-muted">No starred or in-progress DSA problems yet. Great job!</p>`;
    } else {
      dsaSpotEl.innerHTML = spotlight
        .map(
          (prob) => `
          <div class="list-row">
            <div class="list-row-body">
              <div class="list-row-title">${escapeHtml(prob.title)}</div>
              <div class="list-row-meta">
                <span>${escapeHtml(prob.pattern)}</span>
                <span class="badge ${difficultyBadge(prob.difficulty)}">${escapeHtml(prob.difficulty)}</span>
                <span class="badge ${prob.status === "Done" ? "badge-success" : "badge-warning"}">${escapeHtml(prob.status)}</span>
              </div>
            </div>
            <a href="dsa.html" class="btn btn-ghost btn-sm">Open</a>
          </div>`
        )
        .join("");
    }
  }

  // Interview Prep Spotlight
  const intSpotEl = document.getElementById("interviewSpotlightList");
  if (intSpotEl) {
    const pendingInt = interview
      .filter((item) => item.status !== "Confident")
      .slice(0, 4);
    if (!pendingInt.length) {
      intSpotEl.innerHTML = `<p class="text-sm text-muted">All interview questions are marked Confident!</p>`;
    } else {
      intSpotEl.innerHTML = pendingInt
        .map(
          (item) => `
          <div class="list-row">
            <div class="list-row-body">
              <div class="list-row-title">${escapeHtml(item.question)}</div>
              <div class="list-row-meta">
                <span class="badge badge-primary">${escapeHtml(item.type)}</span>
                <span class="badge ${item.status === "Practiced" ? "badge-warning" : "badge-neutral"}">${escapeHtml(item.status)}</span>
              </div>
            </div>
            <a href="interview.html" class="btn btn-ghost btn-sm">Prep</a>
          </div>`
        )
        .join("");
    }
  }
}

// Toggle Today's task directly from dashboard
document.getElementById("todayTasksList")?.addEventListener("click", async (event) => {
  const btn = event.target.closest("[data-toggle-task]");
  if (!btn || !currentData) return;
  const id = btn.getAttribute("data-toggle-task");
  const task = (currentData.dailyTasks || []).find((t) => t.id === id);
  if (!task) return;
  btn.disabled = true;
  try {
    await updateItem("dailyTasks", id, { completed: !task.completed });
    showToast(task.completed ? "Task marked incomplete." : "Great work! Task completed.", "success");
    await renderDashboard();
  } catch (error) {
    btn.disabled = false;
    showToast(error?.message || "Could not update task.", "danger");
  }
});

// Load Starter Roadmap
document.getElementById("loadRoadmapBtn")?.addEventListener("click", async (event) => {
  const btn = event.currentTarget;
  if (btn) btn.disabled = true;
  try {
    const added = await loadStarterRoadmap();
    if (added > 0) {
      showToast(`Added ${added} Starter Roadmap items across all sections!`, "success");
    } else {
      showToast("Starter Roadmap is already loaded.", "info");
    }
    await renderDashboard();
  } catch (error) {
    showToast(error?.message || "Could not load Starter Roadmap.", "danger");
  } finally {
    if (btn) btn.disabled = false;
  }
});

// Reset Sample Data — always confirm and never overwrite real Firestore user data
document.getElementById("resetDemoBtn")?.addEventListener("click", async () => {
  const confirmed = window.confirm(
    "Reset Sample Data?\n\nTo protect your real preparation progress, this will never overwrite signed-in Cloud Firestore data. Click OK to acknowledge and refresh your saved cloud data."
  );
  if (!confirmed) return;

  try {
    await resetDemoData();
  } catch (error) {
    showToast(error?.message || "Reset Sample Data is disabled for signed-in accounts.", "warning");
  }

  try {
    await renderDashboard({ forceRefresh: true });
  } catch (error) {
    showToast(error?.message || "Could not refresh data from Firestore.", "danger");
  }
});

async function initDashboardPage() {
  try {
    const authUser = await requireAuth();
    const profile = await initUserSession(authUser);
    currentUser = profile;
    updateShellUser(profile);
    await renderDashboard();
  } catch (error) {
    showToast(error?.message || "Could not load dashboard data.", "danger");
  }
}

initDashboardPage();
