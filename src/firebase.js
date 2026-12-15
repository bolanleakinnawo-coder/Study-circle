import { initializeApp } from 'firebase/app';
import { browserLocalPersistence, indexedDBLocalPersistence, initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// StudyCircle's Firebase project (studycircle-d8ca8). These values are public by design;
// the rules in firestore.rules are what protect the data.
// Environment variables (VITE_FIREBASE_*) override them if you ever switch projects.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyB4XcUplRIpuQ-twb7zlEVAhg7wvHVzv0o',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'studycircle-d8ca8.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'studycircle-d8ca8',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:1047463979282:web:fdcbcefe14dcdf9d0babcb',
};

export const firebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

export const app = firebaseConfigured ? initializeApp(firebaseConfig) : null;

// Members stay signed in after closing the browser, the installed app, or restarting
// the phone. They are only signed out when they tap Log out, or their account is removed.
export const auth = app
  ? initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] })
  : null;

// Memory cache only: a report is never shown as "submitted" until Firebase confirms it.
export const db = app ? getFirestore(app) : null;
