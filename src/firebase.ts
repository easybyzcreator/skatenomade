import { initializeApp } from "firebase/app";
import { initializeFirestore, getFirestore, Firestore } from "firebase/firestore";
import { getAuth, signInAnonymously } from "firebase/auth";
import { getAnalytics, isSupported, Analytics } from "firebase/analytics";

// Your web app's Firebase configuration (Skate Nômade)
const firebaseConfig = {
  apiKey: "AIzaSyADymQX8A1e-OvELJ9jbgJD_F2YKnDNsoc",
  authDomain: "skate-nomade.firebaseapp.com",
  projectId: "skate-nomade",
  storageBucket: "skate-nomade.firebasestorage.app",
  messagingSenderId: "20897607788",
  appId: "1:20897607788:web:fa7eed4bfc75980596e849",
  measurementId: "G-B099VHNH7S"
};

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;

// Initialize Firebase
const app = initializeApp(firebaseConfig);

let firestoreDb: Firestore;
try {
  firestoreDb = initializeFirestore(app, {
    experimentalAutoDetectLongPolling: true,
  });
} catch {
  firestoreDb = getFirestore(app);
}

export const db = firestoreDb;
export const auth = getAuth(app);

// Keep an anonymous session active when Anonymous Auth is enabled in the Firebase console.
if (typeof window !== 'undefined' && !auth.currentUser) {
  signInAnonymously(auth).catch(() => {
    // Safely ignore if Anonymous Auth is not yet enabled in the console
  });
}

let analyticsInstance: Analytics | null = null;
if (typeof window !== 'undefined') {
  isSupported()
    .then((supported) => {
      if (supported) {
        analyticsInstance = getAnalytics(app);
      }
    })
    .catch(() => {
      // Analytics safely skipped in restricted iframe / browser environments
    });
}

export { analyticsInstance as analytics };

