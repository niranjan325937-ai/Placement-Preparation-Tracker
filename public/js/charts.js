/**
 * charts.js
 * ---------
 * Lightweight, zero-dependency pure-SVG chart renderers.
 * Automatically adapt to Light & Dark mode via CSS variables.
 */

import { escapeHtml } from "./ui.js";

/**
 * Renders a circular progress donut chart with a legend.
 * @param {HTMLElement} container
 * @param {number} percent - 0 to 100
 * @param {string} centerLabel - text below the percentage
 * @param {Array<{label: string, value: number, color: string}>} legendItems
 */
export function renderDonutChart(container, percent, centerLabel, legendItems = []) {
  if (!container) return;
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const dash = (clamped / 100) * circumference;

  const legendHtml = legendItems
    .map(
      (item) => `
        <div class="legend-item">
          <span class="legend-label">
            <span class="legend-dot" style="background:${item.color}"></span>
            <span>${escapeHtml(item.label)}</span>
          </span>
          <strong>${escapeHtml(item.value)}</strong>
        </div>`
    )
    .join("");

  container.innerHTML = `
    <div class="donut-layout">
      <div class="donut-wrap" role="img" aria-label="${clamped}% ${escapeHtml(centerLabel)}">
        <svg class="donut-svg" viewBox="0 0 160 160">
          <circle class="donut-track" cx="80" cy="80" r="${radius}"></circle>
          <circle
            class="donut-segment"
            cx="80" cy="80" r="${radius}"
            stroke="var(--color-primary)"
            stroke-dasharray="${dash} ${circumference}"
            ${clamped === 0 ? 'stroke-opacity="0"' : ""}
          ></circle>
        </svg>
        <div class="donut-center">
          <strong>${clamped}%</strong>
          <span>${escapeHtml(centerLabel)}</span>
        </div>
      </div>
      <div class="donut-legend">${legendHtml}</div>
    </div>
  `;
}

/**
 * Renders horizontal progress bars for each subject/category.
 * @param {HTMLElement} container
 * @param {Array<{label: string, completed: number, total: number, colorClass?: string}>} rows
 */
export function renderHorizontalBars(container, rows = []) {
  if (!container) return;
  if (!rows.length) {
    container.innerHTML = `<p class="text-sm text-muted">No progress data yet.</p>`;
    return;
  }

  container.innerHTML = `
    <div class="bar-list">
      ${rows
        .map((row) => {
          const pct = row.total ? Math.round((row.completed / row.total) * 100) : 0;
          const colorClass = row.colorClass || "";
          return `
            <div class="bar-row">
              <div class="bar-meta">
                <strong>${escapeHtml(row.label)}</strong>
                <span>${row.completed}/${row.total} (${pct}%)</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill ${colorClass}" style="width:${pct}%"></div>
              </div>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

/**
 * Renders a 7-day vertical SVG bar chart for study hours.
 * @param {HTMLElement} container
 * @param {Array<{day: string, hours: number}>} data
 */
export function renderWeeklyBarChart(container, data = []) {
  if (!container || !data.length) return;
  const maxVal = Math.max(4, ...data.map((d) => Number(d.hours) || 0));
  const width = 420;
  const height = 200;
  const padTop = 22;
  const padBottom = 30;
  const chartHeight = height - padTop - padBottom;
  const colWidth = width / data.length;
  const barWidth = Math.min(34, colWidth * 0.56);

  const gridLines = [0, 0.25, 0.5, 0.75, 1]
    .map((ratio) => {
      const y = padTop + chartHeight - ratio * chartHeight;
      return `<line x1="8" y1="${y}" x2="${width - 8}" y2="${y}" stroke="var(--border-color)" stroke-dasharray="3 4" />`;
    })
    .join("");

  const bars = data
    .map((item, idx) => {
      const val = Number(item.hours) || 0;
      const barH = Math.max(4, (val / maxVal) * chartHeight);
      const x = idx * colWidth + (colWidth - barWidth) / 2;
      const y = padTop + chartHeight - barH;
      const isPeak = val === Math.max(...data.map((d) => Number(d.hours) || 0));
      const fill = isPeak ? "var(--color-accent)" : "var(--color-primary)";
      return `
        <g>
          <rect x="${x}" y="${y}" width="${barWidth}" height="${barH}" rx="6" fill="${fill}" opacity="0.92"></rect>
          <text x="${x + barWidth / 2}" y="${y - 6}" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--text-secondary)">${val}h</text>
          <text x="${x + barWidth / 2}" y="${height - 10}" text-anchor="middle" font-size="11" font-weight="600" fill="var(--text-muted)">${escapeHtml(item.day)}</text>
        </g>
      `;
    })
    .join("");

  container.innerHTML = `
    <div class="weekly-chart-box">
      <svg class="weekly-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Weekly study hours bar chart">
        ${gridLines}
        ${bars}
      </svg>
    </div>
  `;
}
