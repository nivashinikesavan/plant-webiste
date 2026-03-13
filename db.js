const PlantopiaDB = (() => {
  const collectionNames = Array.isArray(window.PLANTOPIA_COLLECTIONS)
    ? window.PLANTOPIA_COLLECTIONS.slice()
    : ["planters", "artificialPlanters", "seeds"];
  const adminEmails = (window.PLANTOPIA_ADMIN_EMAILS || []).map((email) =>
    String(email).toLowerCase().trim()
  );

  let app;
  let auth;
  let db;

  const requireFirebaseConfig = () => {
    const cfg = window.PLANTOPIA_FIREBASE_CONFIG;
    if (!cfg || !cfg.apiKey || cfg.apiKey === "YOUR_API_KEY") {
      throw new Error("Firebase config missing. Update firebase-config.js with real project values.");
    }
    return cfg;
  };

  const ensureCollection = (name) => {
    if (!collectionNames.includes(name)) {
      throw new Error(`Unknown collection: ${name}`);
    }
    return name;
  };

  const openDatabase = async () => {
    if (!app) {
      const cfg = requireFirebaseConfig();
      app = firebase.apps.length ? firebase.app() : firebase.initializeApp(cfg);
      auth = firebase.auth();
      db = firebase.firestore();
    }
    return db;
  };

  const collectionRef = (name) => db.collection(ensureCollection(name));

  const toItem = (doc) => ({ docId: doc.id, ...doc.data() });

  const getCollection = async (name) => {
    const snap = await collectionRef(name).get();
    return snap.docs.map(toItem);
  };

  const addItem = async (name, payload) => {
    const ref = await collectionRef(name).add(payload);
    return ref.id;
  };

  const updateItem = async (name, docId, payload) => {
    await collectionRef(name).doc(docId).set(payload, { merge: true });
  };

  const deleteItem = async (name, docId) => {
    await collectionRef(name).doc(docId).delete();
  };

  const subscribeCollection = (name, onChange, onError) =>
    collectionRef(name).onSnapshot(
      (snap) => onChange(snap.docs.map(toItem)),
      (err) => {
        if (onError) onError(err);
      }
    );

  const signInAdmin = async (email, password) => {
    await auth.signInWithEmailAndPassword(email, password);
  };

  const signOutAdmin = async () => {
    await auth.signOut();
  };

  const onAdminAuthChanged = (handler) =>
    auth.onAuthStateChanged((user) => {
      const isAllowedAdmin = !!(
        user && adminEmails.includes(String(user.email || "").toLowerCase())
      );
      handler({ user, isAllowedAdmin });
    });

  return {
    openDatabase,
    getCollection,
    addItem,
    updateItem,
    deleteItem,
    subscribeCollection,
    signInAdmin,
    signOutAdmin,
    onAdminAuthChanged
  };
})();
