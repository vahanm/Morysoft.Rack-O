import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getDatabase } from "firebase/database";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
    apiKey: "AIzaSyAolpssoE4nkdtCkEOrYQN4Fu2eSrIGllI",
    authDomain: "rack-o.firebaseapp.com",
    projectId: "rack-o",
    storageBucket: "rack-o.appspot.com",
    messagingSenderId: "562308595902",
    appId: "1:562308595902:web:575ace075cf349a6aa1eef",
    measurementId: "G-PD6TCN0DZG",
    databaseURL: 'https://rack-o-default-rtdb.europe-west1.firebasedatabase.app',
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;
export const auth = getAuth(app);
export const db = getDatabase(app);

export default app;
