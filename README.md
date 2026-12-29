# Placement Preparation Tracker

A beginner-friendly, responsive web application that helps students organize and track their campus placement preparation across **DSA**, **Aptitude**, **Core CS Subjects**, **Daily Tasks**, and **Interview Preparation**.

## Tech Stack
- **Frontend:** HTML5, CSS3 (Light + Dark mode), Vanilla JavaScript (ES Modules)
- **Authentication:** Firebase Authentication (Email & Password)
- **Database:** Cloud Firestore (private per-user data)
- **Hosting:** Firebase Hosting (not deployed yet)

## Preferences Configured
- Authentication: **Email & Password only** (with password reset)
- Theme: **Clean light mode with a dark mode toggle**
- Starter Roadmap: **Included** (DSA patterns, Aptitude topics, DBMS, OS, Computer Networks, OOP, and common HR questions)

## Build Progress
- [x] **Phase 1:** Project Setup and Configuration
- [x] **Phase 2:** Complete Frontend (HTML, CSS, Vanilla JS, Light/Dark Mode, Sample Data, Progress Charts)
- [ ] **Phase 3:** Connect Firebase Authentication (Email/Password) & Cloud Firestore
- [ ] **Phase 4:** Security Rules Verification, Responsive QA & Polish
- [ ] **Phase 5:** Optional Deployment to Firebase Hosting (when you approve)

## Project Structure (Phase 1 Files)
```text
.
├── public/
│   └── js/
│       └── firebase-config.example.js   # Safe placeholder template
├── .gitignore                           # Protects local firebase-config.js & secrets
├── firebase.json                        # Firebase Hosting & Firestore settings
├── firestore.rules                      # Per-user Firestore security rules
├── firestore.indexes.json               # Firestore query indexes
└── README.md                            # This guide
```

## How to Connect Your Firebase Project (Beginner Steps)
You can do this now or wait until Phase 3 (Login & Registration):

1. Go to [Firebase Console](https://console.firebase.google.com/) and click **Add project**.
2. Give it a name (e.g., `placement-prep-tracker`). Google Analytics is optional.
3. In the left menu, open **Build → Authentication → Get started → Sign-in method**, enable **Email/Password**, and click **Save**.
4. In the left menu, open **Build → Firestore Database → Create database**, choose **Production mode**, pick a nearby location, and click **Enable**.
5. Open **Firestore Database → Rules**, paste the contents of `firestore.rules`, and click **Publish**.
6. Go to **Project Settings (gear icon) → General → Your apps**, click the **Web (`</>`)** icon, register the app, and copy the `firebaseConfig` object.
7. Inside `public/js/`, copy `firebase-config.example.js` and rename the copy to `firebase-config.js`.
8. Paste your real `firebaseConfig` values into `public/js/firebase-config.js`.

## Running Locally (Do Not Deploy Yet)
Because this app uses JavaScript ES Modules (`import` / `export`), open it through a local server instead of double-clicking an HTML file:

- **Option A (Easiest — VS Code):** Install the **Live Server** extension, right-click `public/index.html`, and select **Open with Live Server**.
- **Option B (Python):** Run `python -m http.server 5500 --directory public` in your terminal and open `http://localhost:5500`.

## Security Reminders
- Never commit `public/js/firebase-config.js` to a public GitHub repository (it is already in `.gitignore`).
- Never store user passwords, admin credentials, or service-account JSON keys inside `public/`.
- Keep `firestore.rules` published so every student can only access their own data.
