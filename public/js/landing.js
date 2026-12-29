/**
 * landing.js
 * ----------
 * Handles theme toggle, mobile menu drawer, and smooth scroll on index.html.
 */

import { initThemeToggle, ICONS } from "./ui.js";

initThemeToggle();

// Inject brand logo & menu icon consistently
const navBrandIcon = document.getElementById("landingBrandIcon");
if (navBrandIcon) navBrandIcon.innerHTML = ICONS.logo;

const menuBtn = document.getElementById("landingMenuBtn");
const mobilePanel = document.getElementById("mobileNavPanel");
if (menuBtn) {
  menuBtn.innerHTML = ICONS.menu;
  menuBtn.addEventListener("click", () => {
    mobilePanel?.classList.toggle("open");
  });
}

mobilePanel?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => mobilePanel.classList.remove("open"));
});
