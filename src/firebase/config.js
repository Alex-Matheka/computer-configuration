
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDctj8rPROxYpqs6UTW0VhUCU7unOnwzzg",
  authDomain: "computer-configuration.firebaseapp.com",
  projectId: "computer-configuration",
  storageBucket: "computer-configuration.firebasestorage.app",
  messagingSenderId: "468078565847",
  appId: "1:468078565847:web:f6b9e08005a7e7ecfd5392",
  measurementId: "G-YR3C0VTZ5R"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication
export const auth = getAuth(app);

// Initialize Cloud Firestore
export const db = getFirestore(app);
