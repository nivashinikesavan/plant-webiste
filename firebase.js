import { initializeApp } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.10.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyCVu5fm4vhEziuhgiXvM8keKwY35Me_ZzU",
  authDomain: "potsseeds.firebaseapp.com",
  projectId: "potsseeds",
  storageBucket: "potsseeds.firebasestorage.app",
  messagingSenderId: "581955978416",
  appId: "1:581955978416:web:a80d704a19e9f42afd2775",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

export { app, db, auth };
