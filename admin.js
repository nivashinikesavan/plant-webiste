const loginCard = document.getElementById("loginCard");
const adminPanel = document.getElementById("adminPanel");
const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");
const adminPassInput = document.getElementById("adminPass");
const togglePasswordBtn = document.getElementById("togglePasswordBtn");
const logoutBtn = document.getElementById("logoutBtn");
const saveActiveBtn = document.getElementById("saveActiveBtn");
const saveStatus = document.getElementById("saveStatus");
const firestoreStatus = document.getElementById("firestoreStatus");

const tabButtons = document.querySelectorAll(".admin-tabs button");

const forms = {
  planters: document.querySelector("#planters-form"),
  artificialPlanters: document.querySelector("#artificialPlanters-form"),
  seeds: document.querySelector("#seeds-form")
};

const imageSelects = {
  planters: document.querySelector("[data-image-select=\"planters\"]"),
  artificialPlanters: document.querySelector("[data-image-select=\"artificialPlanters\"]"),
  seeds: document.querySelector("[data-image-select=\"seeds\"]")
};

const lists = {
  planters: document.querySelector("#planters-list"),
  artificialPlanters: document.querySelector("#artificialPlanters-list"),
  seeds: document.querySelector("#seeds-list")
};

const itemsByCollection = {
  planters: [],
  artificialPlanters: [],
  seeds: []
};

const unsubscribeMap = {
  planters: null,
  artificialPlanters: null,
  seeds: null
};

const showTab = (tab) => {
  tabButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tab);
  });

  Object.entries(forms).forEach(([key, form]) => {
    form.classList.toggle("hidden", key !== tab);
  });

  Object.entries(lists).forEach(([key, list]) => {
    list.classList.toggle("hidden", key !== tab);
  });
};

const showLogin = () => {
  loginCard.classList.remove("hidden");
  adminPanel.classList.add("hidden");
};

const showPanel = () => {
  loginCard.classList.add("hidden");
  adminPanel.classList.remove("hidden");
};

const formatTimestamp = () => {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`;
};

const showSavedStatus = (message) => {
  if (!saveStatus) return;
  saveStatus.textContent = `${message} · ${formatTimestamp()}`;
};

const updateFirestoreStatus = (state, detail = "") => {
  if (!firestoreStatus) return;
  const timestamp = formatTimestamp();
  const stateLabel = state === "connected" ? "Connected" : state === "connecting" ? "Connecting" : "Disconnected";
  firestoreStatus.dataset.state = state;
  const extra = detail ? ` · ${detail}` : "";
  firestoreStatus.textContent = `Firestore ${stateLabel}${extra} · ${timestamp}`;
};

const clearForm = (form) => {
  form.reset();
  const status = form.querySelector("[data-status]");
  if (status) status.textContent = "";
  delete form.dataset.editId;
};

const parsePrice = (value) => {
  if (!value) return value;
  const numeric = Number(String(value).replace(/[^0-9.]/g, ""));
  return Number.isFinite(numeric) ? numeric : value;
};

const gatherData = (form) => {
  const data = {};
  new FormData(form).forEach((value, key) => {
    if (value !== "") {
      if (key === "imageSelect") {
        data.imageUrl = String(value).trim();
        return;
      }
      data[key] = key === "price" ? parsePrice(value) : String(value).trim();
    }
  });
  return data;
};

const formatPrice = (value) => {
  if (value === undefined || value === null || value === "") return "";
  const text = String(value);
  return text.startsWith("₹") ? text : `₹${text}`;
};

const renderList = (collectionName, items) => {
  const list = lists[collectionName];
  list.innerHTML = "";

  if (items.length === 0) {
    list.innerHTML = "<p class=\"empty-state\">No items yet.</p>";
    return;
  }

  items.forEach((item) => {
    const card = document.createElement("div");
    card.className = "admin-item";

    const title = document.createElement("h4");
    title.textContent = item.name || "Untitled";

    const meta = document.createElement("p");
    const price = item.price !== undefined ? formatPrice(item.price) : "";
    meta.textContent = [price, item.stock ? `Stock: ${item.stock}` : ""].filter(Boolean).join(" • ");

    const actions = document.createElement("div");
    actions.className = "admin-actions";

    const editBtn = document.createElement("button");
    editBtn.className = "ghost";
    editBtn.type = "button";
    editBtn.textContent = "Edit";
    editBtn.dataset.editId = item.docId;
    editBtn.dataset.collection = collectionName;

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "ghost";
    deleteBtn.type = "button";
    deleteBtn.textContent = "Delete";
    deleteBtn.dataset.deleteId = item.docId;
    deleteBtn.dataset.collection = collectionName;

    actions.append(editBtn, deleteBtn);
    card.append(title, meta, actions);
    list.appendChild(card);
  });
};

const startEdit = (collectionName, item) => {
  const form = forms[collectionName];
  Object.entries(item).forEach(([key, value]) => {
    if (key === "docId") return;
    const input = form.querySelector(`[name=\"${key}\"]`);
    if (input) input.value = value;
  });
  const imageSelect = imageSelects[collectionName];
  if (imageSelect) {
    const match = Array.from(imageSelect.options).find((opt) => opt.value === item.imageUrl);
    imageSelect.value = match ? item.imageUrl : "";
  }
  form.dataset.editId = item.docId;
  showTab(collectionName);
  window.scrollTo({ top: 0, behavior: "smooth" });
  showSavedStatus("Editing item");
};

const bindListEvents = () => {
  Object.values(lists).forEach((list) => {
    list.addEventListener("click", async (event) => {
      const editBtn = event.target.closest("[data-edit-id]");
      const deleteBtn = event.target.closest("[data-delete-id]");

      if (editBtn) {
        const collectionName = editBtn.dataset.collection;
        const editId = editBtn.dataset.editId;
        const item = itemsByCollection[collectionName].find((entry) => entry.docId === editId);
        if (item) startEdit(collectionName, item);
        return;
      }

      if (deleteBtn) {
        const collectionName = deleteBtn.dataset.collection;
        const deleteId = deleteBtn.dataset.deleteId;
        try {
          await PlantopiaDB.deleteItem(collectionName, deleteId);
          showSavedStatus("Deletion saved");
        } catch (error) {
          showSavedStatus("Delete failed");
          console.error(error);
        }
      }
    });
  });
};

const bindFormEvents = () => {
  Object.keys(forms).forEach((collectionName) => {
    const form = forms[collectionName];
    const imageSelect = imageSelects[collectionName];

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const status = form.querySelector("[data-status]");
      if (status) status.textContent = "";
      const data = gatherData(form);
      const editId = form.dataset.editId;

      if (!form.checkValidity()) {
        if (status) status.textContent = "Please fill all required fields.";
        return;
      }

      try {
        if (editId) {
          await PlantopiaDB.updateItem(collectionName, editId, data);
          if (status) status.textContent = "Updated successfully.";
          showSavedStatus("Updated successfully");
        } else {
          await PlantopiaDB.addItem(collectionName, data);
          if (status) status.textContent = "Saved successfully.";
          showSavedStatus("Saved successfully");
        }
        clearForm(form);
      } catch (error) {
        if (status) status.textContent = "Save failed.";
        showSavedStatus("Save failed");
        console.error(error);
      }
    });

    form.querySelector("[data-reset]").addEventListener("click", () => clearForm(form));
  });
};

const loadImageOptions = () => {
  const options = window.PLANTOPIA_IMAGE_OPTIONS || {};
  Object.keys(imageSelects).forEach((collectionName) => {
    const select = imageSelects[collectionName];
    if (!select) return;
    const list = Array.isArray(options[collectionName]) ? options[collectionName] : [];
    select.innerHTML = "<option value=\"\">Select image</option>";
    list.forEach((path) => {
      const option = document.createElement("option");
      option.value = path;
      option.textContent = path;
      select.appendChild(option);
    });
  });
};

const stopRealtime = () => {
  Object.keys(unsubscribeMap).forEach((key) => {
    if (unsubscribeMap[key]) {
      unsubscribeMap[key]();
      unsubscribeMap[key] = null;
    }
  });
};

const startRealtime = () => {
  Object.keys(unsubscribeMap).forEach((collectionName) => {
    if (unsubscribeMap[collectionName]) return;
    updateFirestoreStatus("connecting", "Waiting for realtime feed");
    unsubscribeMap[collectionName] = PlantopiaDB.subscribeCollection(
      collectionName,
      (items) => {
        itemsByCollection[collectionName] = items;
        renderList(collectionName, items);
        updateFirestoreStatus("connected");
      },
      (error) => {
        console.error(error);
        updateFirestoreStatus("disconnected", error.message || "Realtime paused");
      }
    );
  });
};

const bindTabs = () => {
  tabButtons.forEach((button) => {
    button.addEventListener("click", () => showTab(button.dataset.tab));
  });
};

const bindSaveButton = () => {
  saveActiveBtn.addEventListener("click", () => {
    const activeTab = document.querySelector(".admin-tabs button.active");
    const collectionName = activeTab ? activeTab.dataset.tab : null;
    const form = collectionName ? forms[collectionName] : null;
    if (form) form.requestSubmit();
  });
};

const bindLogin = () => {
  togglePasswordBtn.addEventListener("click", () => {
    const show = adminPassInput.type === "password";
    adminPassInput.type = show ? "text" : "password";
    togglePasswordBtn.classList.toggle("is-hidden", !show);
    togglePasswordBtn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    togglePasswordBtn.setAttribute("title", show ? "Hide password" : "Show password");
  });

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    loginError.textContent = "";
    const email = document.getElementById("adminUser").value.trim();
    const password = adminPassInput.value;

    try {
      await PlantopiaDB.signInAdmin(email, password);
      loginForm.reset();
    } catch (error) {
      loginError.textContent = "Invalid email or password.";
    }
  });

  logoutBtn.addEventListener("click", async () => {
    await PlantopiaDB.signOutAdmin();
  });
};

const init = async () => {
  await PlantopiaDB.openDatabase();
  try {
    await PlantopiaDB.signOutAdmin();
  } catch (error) {
    console.error(error);
  }

  bindTabs();
  bindFormEvents();
  bindListEvents();
  loadImageOptions();
  bindSaveButton();
  bindLogin();
  showTab("planters");
  showLogin();

  PlantopiaDB.onAdminAuthChanged(async ({ user, isAllowedAdmin }) => {
    if (!isAllowedAdmin) {
      if (user) {
        loginError.textContent = "This account is not allowed for admin access.";
        await PlantopiaDB.signOutAdmin();
      }
      stopRealtime();
      showLogin();
      return;
    }

    showPanel();
    startRealtime();
  });
};

init().catch((error) => {
  loginError.textContent = "Firebase setup error. Check firebase-config.js.";
  console.error(error);
});
