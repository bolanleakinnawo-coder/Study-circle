import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  updateProfile,
} from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../firebase.js';
import { INVITE_DAYS, MAX_MEMBERS } from '../config.js';
import { addDays, lagosDate } from './dates.js';

// ---------- Errors ----------

const AUTH_MESSAGES = {
  'auth/invalid-credential': 'Incorrect email or password.',
  'auth/wrong-password': 'Incorrect email or password.',
  'auth/user-not-found': 'Incorrect email or password.',
  'auth/invalid-email': 'That email address looks wrong.',
  'auth/weak-password': 'Password must be at least 8 characters.',
  'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
  'auth/network-request-failed': "You're offline. Check your internet connection and try again.",
  'auth/user-disabled': 'This account has been disabled.',
  'auth/missing-email': 'Type your email address first.',
};

export function friendlyError(err) {
  if (!err) return 'Something went wrong. Please try again.';
  if (err.friendly) return err.message;
  if (AUTH_MESSAGES[err.code]) return AUTH_MESSAGES[err.code];
  if (err.code === 'permission-denied') {
    return "That wasn't allowed. If it's just past midnight, refresh the page. Also check your phone's date and time are correct.";
  }
  if (err.code === 'unavailable') return "You're offline. Check your internet connection and try again.";
  return 'Something went wrong. Please try again.';
}

const friendly = (message) => Object.assign(new Error(message), { friendly: true });

// ---------- Group & invites (public checks) ----------

export async function getGroup() {
  const snap = await getDoc(doc(db, 'meta', 'group'));
  return snap.exists() ? snap.data() : null;
}

export async function getInvite(code) {
  if (!code) return null;
  const snap = await getDoc(doc(db, 'invites', code));
  if (!snap.exists()) return null;
  const data = snap.data();
  if (data.usedBy || data.expiresAt.toDate() < new Date()) return null;
  return { code, email: data.email || '' };
}

// ---------- Accounts ----------

async function createOrReuseAccount(email, password, name) {
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: name });
    return { user: cred.user, created: true };
  } catch (err) {
    // A removed member, or a join that failed half-way, can rejoin with the same login.
    if (err.code === 'auth/email-already-in-use') {
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const existing = await getDoc(doc(db, 'members', cred.user.uid));
        if (existing.exists()) throw friendly('You are already a member. Please sign in instead.');
        return { user: cred.user, created: false };
      } catch (inner) {
        if (inner.friendly) throw inner;
        throw friendly('An account with this email already exists. Sign in instead, or use the same password.');
      }
    }
    throw err;
  }
}

async function undoAccount({ user, created }) {
  try {
    if (created) await user.delete();
    else await fbSignOut(auth);
  } catch {
    await fbSignOut(auth).catch(() => {});
  }
}

/** First-time setup: the first person becomes the group admin. */
export async function setUpGroup({ name, email, password }) {
  if (await getGroup()) throw friendly('StudyCircle is already set up. Ask the admin for an invite link.');
  const account = await createOrReuseAccount(email, password, name);
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'members', account.user.uid), {
      name, email: account.user.email, role: 'admin', inviteCode: '', joinedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'meta', 'group'), { memberCount: 1, adminUid: account.user.uid, createdAt: serverTimestamp() });
    await batch.commit();
  } catch (err) {
    await undoAccount(account);
    throw err;
  }
}

/** Join with an invite code. Creates the membership, claims the invite and counts the member in one write. */
export async function joinWithInvite({ name, email, password, code }) {
  const invite = await getInvite(code);
  if (!invite) throw friendly('This invite link is invalid, already used or expired. Ask the admin for a new one.');
  if (invite.email && invite.email !== email.trim().toLowerCase()) {
    throw friendly(`This invite is for ${invite.email}. Use that email address.`);
  }
  const group = await getGroup();
  if (!group) throw friendly('StudyCircle has not been set up yet.');
  if (group.memberCount >= MAX_MEMBERS) {
    throw friendly('StudyCircle is full. Ask the admin to free a place.');
  }

  const account = await createOrReuseAccount(email, password, name);
  try {
    const uid = account.user.uid;
    const batch = writeBatch(db);
    batch.set(doc(db, 'members', uid), {
      name, email: account.user.email, role: 'member', inviteCode: code, joinedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'invites', code), { usedBy: uid, usedAt: serverTimestamp() });
    batch.update(doc(db, 'meta', 'group'), { memberCount: increment(1) });
    await batch.commit();
  } catch (err) {
    await undoAccount(account);
    if (err.code === 'permission-denied') {
      throw friendly('Could not join. The invite may have just been used, or the group is full.');
    }
    throw err;
  }
}

export const signIn = (email, password) => signInWithEmailAndPassword(auth, email, password);
export const signOut = () => fbSignOut(auth);

export const resetPassword = (email) => sendPasswordResetEmail(auth, email.trim());

export async function updateMyName(uid, name) {
  await updateDoc(doc(db, 'members', uid), { name });
  if (auth.currentUser) await updateProfile(auth.currentUser, { displayName: name });
}

// ---------- Reports ----------

/**
 * Submit or edit today's report. The report and the member's day total are written
 * together, so streaks and hours update in the same moment.
 * Resolves only after Firebase has saved it (never "submitted" while offline).
 */
export async function saveTodayReport(uid, fields, { isEdit }) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw friendly("You're offline, so your report has NOT been submitted. Your draft is saved on this phone.");
  }
  const today = lagosDate();
  const reportRef = doc(db, 'reports', `${uid}_${today}`);
  const batch = writeBatch(db);
  if (isEdit) {
    batch.update(reportRef, { ...fields, updatedAt: serverTimestamp() });
  } else {
    batch.set(reportRef, {
      ...fields,
      userId: uid,
      studyDate: today,
      reactedBy: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  batch.set(doc(db, 'stats', uid), { days: { [today]: fields.duration } }, { merge: true });

  // Don't leave the member waiting forever on a bad connection.
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(friendly('The connection is too slow and your report has NOT been confirmed yet. Keep this page open, or try again when your connection improves.')),
      20000
    );
  });
  try {
    await Promise.race([batch.commit(), timeout]);
  } catch (err) {
    if (!isEdit && err.code === 'permission-denied') {
      const existing = await getDoc(reportRef).catch(() => null);
      if (existing?.exists()) throw friendly("You've already checked in today. You can edit today's report instead.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/** Use this week's rest day to cover yesterday, so the streak continues. */
export async function restoreStreak(uid) {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw friendly("You're offline. Connect to the internet to restore your streak.");
  }
  const yesterday = addDays(lagosDate(), -1);
  await setDoc(doc(db, 'stats', uid), { rests: { [yesterday]: true } }, { merge: true });
}

export async function toggleWellDone(reportId, uid, alreadyReacted) {
  await updateDoc(doc(db, 'reports', reportId), {
    reactedBy: alreadyReacted ? arrayRemove(uid) : arrayUnion(uid),
  });
}

// ---------- Admin ----------

function randomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  return Array.from(bytes, (b) => 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 56]).join('');
}

export async function listOpenInvites() {
  const snap = await getDocs(query(collection(db, 'invites'), where('usedBy', '==', null)));
  const now = new Date();
  return snap.docs
    .map((d) => ({ code: d.id, ...d.data() }))
    .filter((i) => i.expiresAt.toDate() > now)
    .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
}

export async function createInvite(uid, email = '') {
  const code = randomCode();
  await setDoc(doc(db, 'invites', code), {
    email: email.trim().toLowerCase(),
    createdBy: uid,
    createdAt: serverTimestamp(),
    expiresAt: new Date(Date.now() + INVITE_DAYS * 86400000),
    usedBy: null,
    usedAt: null,
  });
  return code;
}

export const cancelInvite = (code) => deleteDoc(doc(db, 'invites', code));

export async function removeMember(memberId) {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'members', memberId));
  batch.update(doc(db, 'meta', 'group'), { memberCount: increment(-1) });
  await batch.commit();
}

export function inviteLink(code) {
  return `${window.location.origin}/join?invite=${encodeURIComponent(code)}`;
}
