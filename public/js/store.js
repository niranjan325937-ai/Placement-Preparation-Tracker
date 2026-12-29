/**
 * store.js
 * --------
 * Cloud Firestore data layer for Placement Preparation Tracker.
 *
 * Uses the Firebase v13.5.1 modular SDK and stores all student data under:
 *   users/{uid}                         -> Profile, streak, dailyGoal, weeklyActivity
 *   users/{uid}/dsaItems/{itemId}       -> DSA problem tracker
 *   users/{uid}/aptitudeItems/{itemId}  -> Aptitude practice tracker
 *   users/{uid}/coreTopics/{topicId}    -> Core CS subjects (DBMS, OS, CN, OOP)
 *   users/{uid}/dailyTasks/{taskId}     -> Daily tasks & study planner
 *   users/{uid}/interviewItems/{itemId} -> Interview Q&A and mock logs
 *
 * Access is strictly scoped to the signed-in student by `firestore.rules`.
 * A lightweight in-memory cache (cleared on sign-out) avoids redundant reads
 * within the same page view without persisting student data in localStorage.
 */

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import { db, isFirebaseConfigured } from "./firebase-config.js";
import { getStarterRoadmap, getRelativeDate } from "../data/sample-data.js";

const COLLECTION_KEYS = [
  "dsaItems",
  "aptitudeItems",
  "coreTopics",
  "dailyTasks",
  "interviewItems"
];

const DEFAULT_PROFILE = {
  name: "Student",
  email: "",
  branch: "Computer Science",
  targetRole: "Software Engineer",
  dailyGoal: 4,
  streak: 0,
  lastActiveDate: ""
};

// In-memory state (never persisted to localStorage)
let activeUid = null;
let cachedUser = null;
let cachedCollections = {};
let cachedWeeklyActivity = null;

function createEmptyWeeklyActivity() {
  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => ({
    day,
    hours: 0
  }));
}

function assertReady() {
  if (!isFirebaseConfigured || !db) {
    throw new Error(
      "Firebase is not configured yet. Update public/js/firebase-config.js with your Firebase Console values."
    );
  }
  if (!activeUid) {
    throw new Error("You must be signed in to access your preparation data.");
  }
}

function assertValidCollection(collectionKey) {
  if (!COLLECTION_KEYS.includes(collectionKey)) {
    throw new Error(`Invalid Firestore collection key: "${collectionKey}".`);
  }
}

function userDocRef(uid = activeUid) {
  return doc(db, "users", uid);
}

function subColRef(collectionKey, uid = activeUid) {
  assertValidCollection(collectionKey);
  return collection(db, "users", uid, collectionKey);
}

function itemDocRef(collectionKey, id, uid = activeUid) {
  assertValidCollection(collectionKey);
  return doc(db, "users", uid, collectionKey, id);
}

function toTimestampMs(value) {
  if (!value) return 0;
  if (typeof value.toMillis === "function") return value.toMillis();
  if (typeof value.seconds === "number") return value.seconds * 1000;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function sortByCreatedDesc(items) {
  return [...items].sort((a, b) => {
    const diff = toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt);
    if (diff !== 0) return diff;
    return String(a.id).localeCompare(String(b.id));
  });
}

function normalizeWeeklyActivity(raw) {
  if (Array.isArray(raw) && raw.length === 7) {
    return raw.map((entry) => ({
      day: String(entry.day || ""),
      hours: Number(entry.hours) || 0
    }));
  }
  return createEmptyWeeklyActivity();
}

/** Generate a fallback client-side ID (Firestore auto-generates IDs for writes) */
export function generateId(prefix = "item") {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Return the active signed-in Firebase UID (or null) */
export function getActiveUid() {
  return activeUid;
}

/**
 * Compute the effective study streak based on `lastActiveDate`.
 * Returns 0 if the student has not completed a task today or yesterday.
 */
export function getEffectiveStreak(profile) {
  if (!profile || !profile.lastActiveDate) return 0;
  const today = getRelativeDate(0);
  const yesterday = getRelativeDate(-1);
  if (profile.lastActiveDate === today || profile.lastActiveDate === yesterday) {
    return Math.max(0, Number(profile.streak) || 0);
  }
  return 0;
}

/** Return cached user profile synchronously (used for initial shell paint) */
export function getCachedUser() {
  if (!cachedUser) return { ...DEFAULT_PROFILE };
  return { ...cachedUser, streak: getEffectiveStreak(cachedUser) };
}

/**
 * Bind store operations to the authenticated Firebase user and ensure
 * their `users/{uid}` profile document exists in Cloud Firestore.
 */
export async function initUserSession(authUser, extraProfile = {}) {
  if (!isFirebaseConfigured || !db) {
    throw new Error(
      "Firebase is not configured yet. Update public/js/firebase-config.js with your Firebase Console values."
    );
  }
  if (!authUser || !authUser.uid) {
    clearUser();
    return null;
  }

  if (activeUid !== authUser.uid) {
    cachedCollections = {};
    cachedWeeklyActivity = null;
    cachedUser = null;
  }
  activeUid = authUser.uid;

  const ref = userDocRef(authUser.uid);
  const snap = await getDoc(ref);

  if (!snap.exists()) {
    const derivedName =
      extraProfile.name ||
      authUser.displayName ||
      (authUser.email ? authUser.email.split("@")[0].replace(/[._-]+/g, " ") : "Student");

    const newProfile = {
      name: String(derivedName).trim() || "Student",
      email: authUser.email || extraProfile.email || "",
      branch: String(extraProfile.branch || "Computer Science").trim(),
      targetRole: String(extraProfile.targetRole || "Software Engineer").trim(),
      dailyGoal: Number(extraProfile.dailyGoal) > 0 ? Number(extraProfile.dailyGoal) : 4,
      streak: 0,
      lastActiveDate: "",
      weeklyActivity: createEmptyWeeklyActivity(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    await setDoc(ref, newProfile, { merge: true });
    cachedUser = { ...newProfile, uid: authUser.uid };
    cachedWeeklyActivity = newProfile.weeklyActivity;
  } else {
    const data = snap.data() || {};
    cachedUser = {
      ...DEFAULT_PROFILE,
      ...data,
      email: data.email || authUser.email || "",
      name: data.name || authUser.displayName || DEFAULT_PROFILE.name,
      uid: authUser.uid
    };
    cachedWeeklyActivity = normalizeWeeklyActivity(data.weeklyActivity);
  }

  return getCachedUser();
}

/** Read the current user's profile from cache or Cloud Firestore */
export async function getUser() {
  assertReady();
  if (cachedUser) {
    return { ...cachedUser, streak: getEffectiveStreak(cachedUser) };
  }
  const snap = await getDoc(userDocRef());
  if (!snap.exists()) {
    cachedUser = { ...DEFAULT_PROFILE, uid: activeUid };
    cachedWeeklyActivity = createEmptyWeeklyActivity();
    return { ...cachedUser };
  }
  const data = snap.data() || {};
  cachedUser = { ...DEFAULT_PROFILE, ...data, uid: activeUid };
  cachedWeeklyActivity = normalizeWeeklyActivity(data.weeklyActivity);
  return { ...cachedUser, streak: getEffectiveStreak(cachedUser) };
}

/** Update fields on `users/{uid}` in Cloud Firestore */
export async function saveUser(userPatch) {
  assertReady();
  const payload = {
    ...userPatch,
    updatedAt: serverTimestamp()
  };
  await setDoc(userDocRef(), payload, { merge: true });
  cachedUser = { ...(cachedUser || DEFAULT_PROFILE), ...userPatch, uid: activeUid };
  if (userPatch.weeklyActivity) {
    cachedWeeklyActivity = normalizeWeeklyActivity(userPatch.weeklyActivity);
  }
  return { ...cachedUser };
}

/** Clear active user session and in-memory caches on sign-out */
export function clearUser() {
  activeUid = null;
  cachedUser = null;
  cachedCollections = {};
  cachedWeeklyActivity = null;
}

/** Record daily completion streak when a student completes a task */
async function recordDailyCompletion() {
  if (!activeUid || !db) return;
  const today = getRelativeDate(0);
  const yesterday = getRelativeDate(-1);
  const profile = cachedUser || (await getUser());

  if (profile.lastActiveDate === today) {
    return;
  }

  const nextStreak =
    profile.lastActiveDate === yesterday
      ? (Number(profile.streak) || 0) + 1
      : 1;

  try {
    await saveUser({ streak: nextStreak, lastActiveDate: today });
  } catch (err) {
    console.warn("Could not update study streak:", err);
  }
}

/** Read one Firestore subcollection (uses in-memory cache unless forceRefresh=true) */
export async function getCollection(collectionKey, { forceRefresh = false } = {}) {
  assertReady();
  assertValidCollection(collectionKey);

  if (!forceRefresh && Array.isArray(cachedCollections[collectionKey])) {
    return [...cachedCollections[collectionKey]];
  }

  const snap = await getDocs(subColRef(collectionKey));
  const items = sortByCreatedDesc(
    snap.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data()
    }))
  );

  cachedCollections[collectionKey] = items;
  return [...items];
}

/** Read all student collections and weekly activity from Cloud Firestore */
export async function getData({ forceRefresh = false } = {}) {
  assertReady();

  const [dsaItems, aptitudeItems, coreTopics, dailyTasks, interviewItems, profile] =
    await Promise.all([
      getCollection("dsaItems", { forceRefresh }),
      getCollection("aptitudeItems", { forceRefresh }),
      getCollection("coreTopics", { forceRefresh }),
      getCollection("dailyTasks", { forceRefresh }),
      getCollection("interviewItems", { forceRefresh }),
      forceRefresh ? fetchFreshProfile() : getUser()
    ]);

  return {
    dsaItems,
    aptitudeItems,
    coreTopics,
    dailyTasks,
    interviewItems,
    weeklyActivity: normalizeWeeklyActivity(
      profile?.weeklyActivity || cachedWeeklyActivity
    )
  };
}

async function fetchFreshProfile() {
  const snap = await getDoc(userDocRef());
  const data = snap.exists() ? snap.data() || {} : {};
  cachedUser = { ...DEFAULT_PROFILE, ...data, uid: activeUid };
  cachedWeeklyActivity = normalizeWeeklyActivity(data.weeklyActivity);
  return { ...cachedUser, streak: getEffectiveStreak(cachedUser) };
}

/** Add one item document to `users/{uid}/{collectionKey}` */
export async function addItem(collectionKey, item) {
  assertReady();
  assertValidCollection(collectionKey);

  const nowIso = new Date().toISOString();
  const payload = {
    ...item,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  const docRef = await addDoc(subColRef(collectionKey), payload);
  const created = {
    id: docRef.id,
    ...item,
    createdAt: nowIso,
    updatedAt: nowIso
  };

  const current = Array.isArray(cachedCollections[collectionKey])
    ? cachedCollections[collectionKey]
    : [];
  cachedCollections[collectionKey] = [created, ...current];

  if (collectionKey === "dailyTasks" && item.completed === true) {
    await recordDailyCompletion();
  }

  return created;
}

/** Update fields on an existing Firestore document */
export async function updateItem(collectionKey, id, patch) {
  assertReady();
  assertValidCollection(collectionKey);

  if (!id) {
    throw new Error("Item ID is required to update a record.");
  }

  await updateDoc(itemDocRef(collectionKey, id), {
    ...patch,
    updatedAt: serverTimestamp()
  });

  const list = Array.isArray(cachedCollections[collectionKey])
    ? cachedCollections[collectionKey]
    : [];
  const index = list.findIndex((entry) => entry.id === id);
  let updated = { id, ...patch };
  if (index !== -1) {
    updated = { ...list[index], ...patch, updatedAt: new Date().toISOString() };
    list[index] = updated;
    cachedCollections[collectionKey] = [...list];
  }

  if (collectionKey === "dailyTasks" && patch.completed === true) {
    await recordDailyCompletion();
  }

  return updated;
}

/** Delete an existing Firestore document */
export async function deleteItem(collectionKey, id) {
  assertReady();
  assertValidCollection(collectionKey);

  if (!id) {
    throw new Error("Item ID is required to delete a record.");
  }

  await deleteDoc(itemDocRef(collectionKey, id));

  if (Array.isArray(cachedCollections[collectionKey])) {
    cachedCollections[collectionKey] = cachedCollections[collectionKey].filter(
      (entry) => entry.id !== id
    );
  }
}

/**
 * Atomically merge Starter Roadmap items into Cloud Firestore using a write batch,
 * skipping any item whose title/topic/question already exists.
 * Returns the count of newly added documents.
 */
export async function loadStarterRoadmap() {
  assertReady();

  const roadmap = getStarterRoadmap();
  const [dsaItems, aptitudeItems, coreTopics, interviewItems] = await Promise.all([
    getCollection("dsaItems", { forceRefresh: true }),
    getCollection("aptitudeItems", { forceRefresh: true }),
    getCollection("coreTopics", { forceRefresh: true }),
    getCollection("interviewItems", { forceRefresh: true })
  ]);

  const existingByKey = {
    dsaItems,
    aptitudeItems,
    coreTopics,
    interviewItems
  };

  const batch = writeBatch(db);
  const additions = {
    dsaItems: [],
    aptitudeItems: [],
    coreTopics: [],
    interviewItems: []
  };
  let added = 0;
  const nowIso = new Date().toISOString();

  const queueMissing = (collectionKey, incoming, uniqueField) => {
    const seen = new Set(
      (existingByKey[collectionKey] || []).map((item) =>
        String(item[uniqueField] || "").trim().toLowerCase()
      )
    );
    incoming.forEach((entry) => {
      const key = String(entry[uniqueField] || "").trim().toLowerCase();
      if (!key || seen.has(key)) return;
      seen.add(key);

      const newRef = doc(subColRef(collectionKey));
      batch.set(newRef, {
        ...entry,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      additions[collectionKey].push({
        id: newRef.id,
        ...entry,
        createdAt: nowIso,
        updatedAt: nowIso
      });
      added += 1;
    });
  };

  queueMissing("dsaItems", roadmap.dsaItems, "title");
  queueMissing("aptitudeItems", roadmap.aptitudeItems, "title");
  queueMissing("coreTopics", roadmap.coreTopics, "topic");
  queueMissing("interviewItems", roadmap.interviewItems, "question");

  if (added === 0) {
    return 0;
  }

  await batch.commit();

  Object.keys(additions).forEach((collectionKey) => {
    if (additions[collectionKey].length > 0) {
      cachedCollections[collectionKey] = [
        ...additions[collectionKey],
        ...(existingByKey[collectionKey] || [])
      ];
    }
  });

  return added;
}

/**
 * Safety guard: never allow demo sample data to overwrite a real signed-in
 * student's Cloud Firestore workspace.
 */
export async function resetDemoData() {
  if (activeUid) {
    throw new Error(
      "Reset Sample Data is disabled for signed-in accounts to protect your Firestore data."
    );
  }
  throw new Error("Sign in to manage your preparation data in Cloud Firestore.");
}

/** Clear cached data and refresh from Firestore */
export async function refreshAllData() {
  return getData({ forceRefresh: true });
}
