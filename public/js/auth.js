/**
 * auth.js
 * -------
 * Firebase Authentication integration (modular SDK v13.5.1):
 * - Email & Password Registration (creates Firestore profile document)
 * - Email & Password Login (wires Remember Me persistence)
 * - Password Reset email via Forgot Password modal
 * - Sign Out (clears in-memory session cache)
 * - Route guard (`requireAuth`) for protected app pages
 *
 * Page DOM event listeners only run on `login.html` and `register.html`,
 * so importing `logoutUser` or `requireAuth` from other modules has no
 * side effects.
 */

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import { auth, isFirebaseConfigured } from "./firebase-config.js";
import { initUserSession, clearUser } from "./store.js";
import {
  initThemeToggle,
  initModalDismissal,
  openModal,
  closeModal,
  showToast,
  ICONS
} from "./ui.js";

let isSubmittingAuth = false;

/* ---------- Friendly Firebase Auth Error Messages ---------- */
export function getAuthErrorMessage(error) {
  const code = error?.code || "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid email or password. Please double-check your details and try again.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in instead.";
    case "auth/weak-password":
      return "Password is too weak. Use at least 6 characters (mix letters, numbers, and symbols).";
    case "auth/invalid-email":
      return "Please enter a valid email address (for example, student@college.edu).";
    case "auth/missing-email":
      return "Please enter your email address first.";
    case "auth/missing-password":
      return "Please enter your password.";
    case "auth/too-many-requests":
      return "Too many failed attempts. Please wait a few minutes and try again.";
    case "auth/network-request-failed":
      return "Network error. Check your internet connection and try again.";
    case "auth/operation-not-allowed":
      return "Email/Password sign-in is disabled in your Firebase Console settings.";
    case "auth/user-disabled":
      return "This account has been disabled. Please contact support.";
    case "auth/invalid-api-key":
      return "Invalid Firebase API key in public/js/firebase-config.js.";
    case "auth/app-not-authorized":
      return "This domain is not authorized in Firebase Authentication settings.";
    case "auth/requires-recent-login":
      return "For security, please sign out and sign back in before continuing.";
    case "auth/internal-error":
      return "Something went wrong with Firebase Authentication. Please try again.";
    default:
      return error?.message || "Authentication failed. Please try again.";
  }
}

/** Map a Firebase Auth error code to the most relevant inline form error element */
function getAuthErrorField(error, mode) {
  const code = error?.code || "";
  if (mode === "register") {
    if (code === "auth/weak-password" || code === "auth/missing-password") {
      return "regPasswordError";
    }
    if (code === "auth/email-already-in-use" || code === "auth/invalid-email" || code === "auth/missing-email") {
      return "regEmailError";
    }
    return "regConfirmError";
  }
  if (code === "auth/invalid-email" || code === "auth/missing-email") {
    return "loginEmailError";
  }
  return "loginPasswordError";
}

function ensureConfigured() {
  if (!isFirebaseConfigured || !auth) {
    throw new Error(
      "Firebase is not configured yet. Add your Firebase Console config to public/js/firebase-config.js."
    );
  }
}

/* ---------- Exported Auth Operations ---------- */

/** Register a new student account and initialize their Firestore profile */
export async function registerWithEmail({
  name,
  email,
  branch,
  targetRole,
  password
}) {
  ensureConfigured();
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  if (name) {
    await updateProfile(credential.user, { displayName: name });
  }
  await initUserSession(credential.user, {
    name,
    email,
    branch: branch || "Computer Science",
    targetRole: targetRole || "Software Engineer"
  });
  return credential.user;
}

/** Sign in an existing student with optional Remember Me persistence */
export async function loginWithEmail({ email, password, rememberMe = true }) {
  ensureConfigured();
  await setPersistence(
    auth,
    rememberMe ? browserLocalPersistence : browserSessionPersistence
  );
  const credential = await signInWithEmailAndPassword(auth, email, password);
  await initUserSession(credential.user);
  return credential.user;
}

/** Send a Firebase Password Reset email */
export async function sendPasswordReset(email) {
  ensureConfigured();
  await sendPasswordResetEmail(auth, email);
}

/** Sign out of Firebase Auth and clear in-memory student data */
export async function logoutUser() {
  clearUser();
  if (isFirebaseConfigured && auth) {
    await signOut(auth);
  }
}

/**
 * Protect private app pages. Resolves with the signed-in Firebase User
 * once auth state is ready, or redirects to `login.html`.
 */
export function requireAuth() {
  return new Promise((resolve, reject) => {
    if (!isFirebaseConfigured || !auth) {
      const error = new Error(
        "Firebase is not configured yet. Update public/js/firebase-config.js with your project values."
      );
      showConfigWarningBanner(error.message);
      reject(error);
      return;
    }

    const unsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        unsubscribe();
        if (!user) {
          clearUser();
          window.location.replace("login.html");
          return;
        }
        resolve(user);
      },
      (err) => {
        unsubscribe();
        reject(err);
      }
    );
  });
}

function showConfigWarningBanner(message) {
  const host = document.querySelector(".page-content") || document.querySelector(".auth-card");
  if (!host || document.getElementById("firebaseSetupBanner")) return;
  const banner = document.createElement("div");
  banner.id = "firebaseSetupBanner";
  banner.className = "demo-banner";
  banner.setAttribute("role", "alert");
  banner.innerHTML = `<span><strong>Setup Required:</strong> ${message.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]))}</span>`;
  host.prepend(banner);
}

/* ---------- Auth Page UI Binding (login.html & register.html only) ---------- */
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function setError(id, msg) {
  const el = document.getElementById(id);
  if (el) el.textContent = msg;
}

function setButtonBusy(button, isBusy, busyText) {
  if (!button) return;
  if (isBusy) {
    button.dataset.originalText = button.textContent;
    button.textContent = busyText;
    button.disabled = true;
  } else {
    button.textContent = button.dataset.originalText || button.textContent;
    button.disabled = false;
  }
}

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

if (loginForm || registerForm) {
  initThemeToggle();
  initModalDismissal();

  // Render reusable brand icons
  document.querySelectorAll("[data-brand-icon]").forEach((el) => {
    el.innerHTML = ICONS.logo;
  });

  // Password show/hide toggles
  document.querySelectorAll("[data-toggle-password]").forEach((btn) => {
    btn.innerHTML = ICONS.eye;
    btn.addEventListener("click", () => {
      const input = document.getElementById(btn.getAttribute("data-toggle-password"));
      if (!input) return;
      const isHidden = input.type === "password";
      input.type = isHidden ? "text" : "password";
      btn.innerHTML = isHidden ? ICONS.eyeOff : ICONS.eye;
      btn.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
    });
  });

  if (!isFirebaseConfigured || !auth) {
    showConfigWarningBanner(
      "Replace the placeholder values in public/js/firebase-config.js with your Firebase Web App config to enable login and registration."
    );
  } else {
    // If already signed in, go straight to the dashboard (unless mid-submit)
    onAuthStateChanged(auth, (user) => {
      if (user && !isSubmittingAuth) {
        window.location.replace("dashboard.html");
      }
    });
  }

  /* ---------- Login Form ---------- */
  if (loginForm) {
    const loginSubmitBtn = loginForm.querySelector('button[type="submit"]');

    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const email = document.getElementById("loginEmail").value.trim();
      const password = document.getElementById("loginPassword").value;
      const rememberMe = Boolean(document.getElementById("rememberMe")?.checked);
      let valid = true;

      setError("loginEmailError", "");
      setError("loginPasswordError", "");

      if (!isValidEmail(email)) {
        setError("loginEmailError", "Please enter a valid email address.");
        valid = false;
      }
      if (password.length < 6) {
        setError("loginPasswordError", "Password must be at least 6 characters.");
        valid = false;
      }
      if (!valid) return;

      isSubmittingAuth = true;
      setButtonBusy(loginSubmitBtn, true, "Signing In...");

      try {
        await loginWithEmail({ email, password, rememberMe });
        showToast("Signed in successfully! Opening dashboard...", "success");
        setTimeout(() => {
          window.location.href = "dashboard.html";
        }, 400);
      } catch (error) {
        isSubmittingAuth = false;
        const msg = getAuthErrorMessage(error);
        const fieldId = getAuthErrorField(error, "login");
        setError(fieldId, msg);
        showToast(msg, "danger");
        setButtonBusy(loginSubmitBtn, false);
      }
    });

    document.getElementById("openForgotBtn")?.addEventListener("click", (e) => {
      e.preventDefault();
      setError("forgotEmailError", "");
      const currentEmail = document.getElementById("loginEmail")?.value.trim();
      const forgotInput = document.getElementById("forgotEmail");
      if (currentEmail && forgotInput && !forgotInput.value) {
        forgotInput.value = currentEmail;
      }
      openModal("forgotModal");
    });

    document.getElementById("forgotForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const resetEmail = document.getElementById("forgotEmail").value.trim();
      const resetBtn = e.target.querySelector('button[type="submit"]');

      if (!isValidEmail(resetEmail)) {
        setError("forgotEmailError", "Enter a valid email address.");
        return;
      }
      setError("forgotEmailError", "");
      setButtonBusy(resetBtn, true, "Sending...");

      try {
        await sendPasswordReset(resetEmail);
        closeModal("forgotModal");
        showToast("Password reset link sent! Check your email inbox.", "success");
      } catch (error) {
        const msg = getAuthErrorMessage(error);
        setError("forgotEmailError", msg);
        showToast(msg, "danger");
      } finally {
        setButtonBusy(resetBtn, false);
      }
    });
  }

  /* ---------- Registration Form ---------- */
  if (registerForm) {
    const regSubmitBtn = registerForm.querySelector('button[type="submit"]');
    const passwordInput = document.getElementById("regPassword");
    const strengthFill = document.getElementById("strengthFill");
    const strengthLabel = document.getElementById("strengthLabel");

    passwordInput?.addEventListener("input", () => {
      const val = passwordInput.value;
      let score = 0;
      if (val.length >= 6) score += 1;
      if (val.length >= 10) score += 1;
      if (/[A-Z]/.test(val) && /[0-9]/.test(val)) score += 1;
      if (/[^A-Za-z0-9]/.test(val)) score += 1;

      const states = [
        { width: "0%", color: "transparent", text: "At least 6 characters" },
        { width: "25%", color: "var(--color-danger)", text: "Weak password" },
        { width: "55%", color: "var(--color-warning)", text: "Fair password" },
        { width: "80%", color: "var(--color-info)", text: "Good password" },
        { width: "100%", color: "var(--color-success)", text: "Strong password" }
      ];
      const current = states[val ? Math.max(1, score) : 0];
      if (strengthFill) {
        strengthFill.style.width = current.width;
        strengthFill.style.backgroundColor = current.color;
      }
      if (strengthLabel) strengthLabel.textContent = current.text;
    });

    registerForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const name = document.getElementById("regName").value.trim();
      const email = document.getElementById("regEmail").value.trim();
      const branch = document.getElementById("regBranch").value.trim();
      const targetRole = document.getElementById("regRole").value.trim();
      const password = document.getElementById("regPassword").value;
      const confirm = document.getElementById("regConfirm").value;

      let valid = true;
      ["regNameError", "regEmailError", "regPasswordError", "regConfirmError"].forEach(
        (id) => setError(id, "")
      );

      if (name.length < 2) {
        setError("regNameError", "Please enter your full name.");
        valid = false;
      }
      if (!isValidEmail(email)) {
        setError("regEmailError", "Please enter a valid email address.");
        valid = false;
      }
      if (password.length < 6) {
        setError("regPasswordError", "Password must be at least 6 characters.");
        valid = false;
      }
      if (confirm !== password) {
        setError("regConfirmError", "Passwords do not match.");
        valid = false;
      }
      if (!valid) return;

      isSubmittingAuth = true;
      setButtonBusy(regSubmitBtn, true, "Creating Account...");

      try {
        await registerWithEmail({ name, email, branch, targetRole, password });
        showToast("Account created! Redirecting to dashboard...", "success");
        setTimeout(() => {
          window.location.href = "dashboard.html";
        }, 450);
      } catch (error) {
        isSubmittingAuth = false;
        const msg = getAuthErrorMessage(error);
        const fieldId = getAuthErrorField(error, "register");
        setError(fieldId, msg);
        showToast(msg, "danger");
        setButtonBusy(regSubmitBtn, false);
      }
    });
  }
}
