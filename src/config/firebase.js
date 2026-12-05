import { initializeApp } from 'firebase/app';
import { getStorage } from 'firebase/storage';

// Values come from online-shop-client/.env (REACT_APP_FIREBASE_*).
const firebaseConfig = {
    apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
    authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
    storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.REACT_APP_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
    firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.storageBucket
);

if (!isFirebaseConfigured) {
    console.warn('Firebase is not configured. Set the REACT_APP_FIREBASE_* variables in .env to enable image uploads.');
}

const app = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;

export const storage = app ? getStorage(app) : null;
