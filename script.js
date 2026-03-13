const grids = {
  planters: document.querySelector("#planters-grid"),
  artificialPlanters: document.querySelector("#artificial-planters-grid"),
  seeds: document.querySelector("#seeds-grid")
};

const modal = document.querySelector("#productModal");
const modalContent = document.querySelector("#productModalContent");
const closeModalBtn = document.querySelector("#closeModal");
const cartPanel = document.querySelector("#cartPanel");
const cartItemsEl = document.querySelector("#cartItems");
const cartTotalEl = document.querySelector("#cartTotal");
const cartCountEl = document.querySelector("#cartCount");
const cartToggleBtn = document.querySelector(".cart-icon");
const closeCartBtn = document.querySelector("#closeCart");

const itemsByCollection = {
  planters: [],
  artificialPlanters: [],
  seeds: []
};

const cart = new Map();

const observer = "IntersectionObserver" in window
  ? new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("reveal-active");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.2 }
  )
  : null;

const formatPrice = (value) => {
  if (value === undefined || value === null || value === "") return null;
  const number = Number(value);
  if (Number.isFinite(number)) {
    return `₹${number}`;
  }
  return String(value).startsWith("₹") ? String(value) : `₹${value}`;
};

const addField = (container, label, value) => {
  if (!value && value !== 0) return;
  const line = document.createElement("p");
  line.innerHTML = `<span class="field-label">${label}:</span> ${value}`;
  container.appendChild(line);
};

const normalizeImagePath = (value) => {
  if (!value) return "";
  const raw = String(value).trim();
  if (!raw) return "";
  if (raw.startsWith("images/")) return raw;
  if (raw.startsWith("/images/")) return raw.slice(1);
  const slashIndex = raw.indexOf("/images/");
  if (slashIndex >= 0) return raw.slice(slashIndex + 1);
  const backIndex = raw.indexOf("\\images\\");
  if (backIndex >= 0) {
    return raw.slice(backIndex + 1).replace(/\\/g, "/");
  }
  return raw;
};

const createCard = (item, type, delay) => {
  const card = document.createElement("article");
  card.className = "card reveal";
  card.style.setProperty("--delay", `${delay}ms`);
  card.dataset.id = item.id || item.docId || "";
  card.dataset.collection = type;

  const media = document.createElement("div");
  media.className = "card-media" + (type === "seeds" ? " seed" : "");

  const imagePath = normalizeImagePath(item.imageUrl);
  if (imagePath) {
    const img = document.createElement("img");
    img.src = imagePath;
    img.alt = item.name || "Product image";
    media.appendChild(img);
  } else {
    const placeholder = document.createElement("div");
    placeholder.className = "media-placeholder";
    placeholder.textContent = "Image";
    media.appendChild(placeholder);
  }

  const body = document.createElement("div");
  body.className = "card-body";

  const title = document.createElement("h3");
  title.textContent = item.name || "Untitled";
  body.appendChild(title);

  const price = formatPrice(item.price);
  if (price) {
    const priceEl = document.createElement("p");
    priceEl.className = "price";
    priceEl.textContent = price;
    body.appendChild(priceEl);
  }

  const cartBtn = document.createElement("button");
  cartBtn.type = "button";
  cartBtn.className = "cta cart-btn";
  cartBtn.textContent = "Add to cart";
  cartBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    addToCart(item, type);
  });
  body.appendChild(cartBtn);

  card.appendChild(media);
  card.appendChild(body);

  if (observer) {
    observer.observe(card);
  } else {
    card.classList.add("reveal-active");
  }

  return card;
};

const setLoading = (grid) => {
  if (!grid) return;
  grid.innerHTML = "<p class=\"empty-state\">Loading items...</p>";
};

const setEmpty = (grid, message) => {
  if (!grid) return;
  grid.innerHTML = `<p class=\"empty-state\">${message}</p>`;
};

const renderCollection = (collectionName, items) => {
  const grid = grids[collectionName];
  if (!grid) return;

  if (!items.length) {
    setEmpty(grid, "No items yet. Check back soon.");
    return;
  }

  itemsByCollection[collectionName] = items;
  grid.innerHTML = "";
  let delay = 0;
  items.forEach((item) => {
    grid.appendChild(createCard(item, collectionName, delay));
    delay += 90;
  });
};

const openModal = (item, collectionName) => {
  if (!modal || !modalContent) return;
  const imagePath = normalizeImagePath(item.imageUrl);
  const price = formatPrice(item.price) || "";
  const details = document.createElement("div");
  details.className = "modal-content";

  const media = document.createElement("div");
  media.className = "modal-media";
  if (imagePath) {
    const img = document.createElement("img");
    img.src = imagePath;
    img.alt = item.name || "Product image";
    media.appendChild(img);
  }

  const body = document.createElement("div");
  body.className = "modal-body";
  const title = document.createElement("h3");
  title.textContent = item.name || "Untitled";
  body.appendChild(title);

  if (price) {
    const priceEl = document.createElement("p");
    priceEl.className = "price";
    const suffix = collectionName === "seeds" && item.quantity ? ` • ${item.quantity}` : "";
    priceEl.textContent = `${price}${suffix}`;
    body.appendChild(priceEl);
  }

  if (item.description) {
    const desc = document.createElement("p");
    desc.textContent = item.description;
    body.appendChild(desc);
  }

  if (collectionName === "seeds") {
    addField(body, "Best for", item.suitableFor);
    addField(body, "Sow", item.sow);
    addField(body, "Maintain", item.maintain);
  } else {
    addField(body, "Use", item.suitableFor);
    addField(body, "Indoor/Outdoor", item.indoorOutdoor);
    addField(body, "Color", item.color);
    addField(body, "Material", item.material);
  }

  addField(body, "Stock", item.stock);
  const offerValue = Number(String(item.offer ?? "").replace(/[^0-9.]/g, ""));
  if (Number.isFinite(offerValue) && offerValue > 0) {
    addField(body, "Offer", `${offerValue}%`);
  }

  details.append(media, body);
  modalContent.innerHTML = "";
  modalContent.appendChild(details);
  modal.showModal();
};

const triggerCartGlow = () => {
  if (!cartToggleBtn) return;
  cartToggleBtn.classList.add("glow");
  window.setTimeout(() => {
    cartToggleBtn.classList.remove("glow");
  }, 700);
};

const getCartKey = (item, collectionName) => `${collectionName}:${item.id || item.docId}`;

const addToCart = (item, collectionName) => {
  const key = getCartKey(item, collectionName);
  const offerValue = Number(String(item.offer ?? "").replace(/[^0-9.]/g, ""));
  const existing = cart.get(key);
  if (existing) {
    existing.qty += 1;
    existing.lastAdded = Date.now();
  } else {
    cart.set(key, {
      key,
      collection: collectionName,
      name: item.name || "Untitled",
      price: Number(item.price) || 0,
      offer: Number.isFinite(offerValue) && offerValue > 0 ? offerValue : 0,
      imageUrl: normalizeImagePath(item.imageUrl),
      qty: 1,
      lastAdded: Date.now()
    });
  }
  renderCart();
  triggerCartGlow();
};

const updateCartQty = (key, delta) => {
  const entry = cart.get(key);
  if (!entry) return;
  entry.qty += delta;
  if (entry.qty <= 0) {
    cart.delete(key);
  }
  renderCart();
};

const renderCart = () => {
  if (!cartItemsEl) return;
  cartItemsEl.innerHTML = "";
  let total = 0;
  let count = 0;

  const entries = Array.from(cart.values()).sort((a, b) => b.lastAdded - a.lastAdded);
  entries.forEach((entry) => {
    const discount = entry.offer ? entry.price * (entry.offer / 100) : 0;
    const finalPrice = Math.max(0, entry.price - discount);
    total += finalPrice * entry.qty;
    count += entry.qty;

    const row = document.createElement("div");
    row.className = "cart-item";

    const img = document.createElement("img");
    img.src = entry.imageUrl || "";
    img.alt = entry.name;

    const info = document.createElement("div");
    info.className = "cart-info";
    const title = document.createElement("h4");
    title.textContent = entry.name;
    const meta = document.createElement("p");
    meta.className = "cart-meta";
    meta.textContent = entry.collection === "seeds" ? "Seed pack" : "Planter";

    const actions = document.createElement("div");
    actions.className = "cart-actions";
    const qty = document.createElement("div");
    qty.className = "cart-qty";
    const minus = document.createElement("button");
    minus.type = "button";
    minus.textContent = "-";
    minus.addEventListener("click", () => updateCartQty(entry.key, -1));
    const value = document.createElement("span");
    value.textContent = entry.qty;
    const plus = document.createElement("button");
    plus.type = "button";
    plus.textContent = "+";
    plus.addEventListener("click", () => updateCartQty(entry.key, 1));
    qty.append(minus, value, plus);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "cart-remove";
    remove.textContent = "Remove";
    remove.addEventListener("click", () => {
      cart.delete(entry.key);
      renderCart();
    });

    actions.append(qty, remove);
    info.append(title, meta, actions);

    const price = document.createElement("div");
    price.className = "cart-price";
    if (entry.offer) {
      price.innerHTML = `<span class="price-strike">₹${entry.price}</span><span class="price-final">₹${finalPrice}</span>`;
    } else {
      price.textContent = `₹${finalPrice}`;
    }

    row.append(img, info, price);
    cartItemsEl.appendChild(row);
  });

  if (cartTotalEl) cartTotalEl.textContent = `₹${total}`;
  if (cartCountEl) cartCountEl.textContent = String(count);
  if (cart.size === 0) {
    cartItemsEl.innerHTML = "<p class=\"empty-state\">Your cart is empty.</p>";
  } else {
    cartItemsEl.scrollTop = 0;
  }
};

const openCart = () => {
  if (cartPanel) cartPanel.classList.add("open");
};

const closeCart = () => {
  if (cartPanel) cartPanel.classList.remove("open");
};

const bindModalEvents = () => {
  if (closeModalBtn) {
    closeModalBtn.addEventListener("click", () => modal.close());
  }
  modal.addEventListener("click", (event) => {
    const rect = modal.getBoundingClientRect();
    const inside =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;
    if (!inside) modal.close();
  });
};

const bindCartEvents = () => {
  if (cartToggleBtn) {
    cartToggleBtn.addEventListener("click", () => {
      if (cartPanel.classList.contains("open")) {
        closeCart();
      } else {
        openCart();
      }
    });
  }
  if (closeCartBtn) {
    closeCartBtn.addEventListener("click", closeCart);
  }
};

const bindCardEvents = () => {
  Object.entries(grids).forEach(([collectionName, grid]) => {
    if (!grid) return;
    grid.addEventListener("click", (event) => {
      const card = event.target.closest(".card");
      if (!card) return;
      const id = card.dataset.id;
      const items = itemsByCollection[collectionName] || [];
      const item = items.find((entry) => String(entry.id || entry.docId) === String(id));
      if (item) openModal(item, collectionName);
    });
  });
};

const subscribeCollection = (collectionName) => {
  const grid = grids[collectionName];
  if (!grid) return;

  setLoading(grid);
  PlantopiaDB.subscribeCollection(
    collectionName,
    (items) => {
      renderCollection(collectionName, items);
    },
    () => {
      setEmpty(grid, "Unable to load items right now.");
    }
  );
};

const init = async () => {
  await PlantopiaDB.openDatabase();
  bindModalEvents();
  bindCartEvents();
  bindCardEvents();
  subscribeCollection("planters");
  subscribeCollection("artificialPlanters");
  subscribeCollection("seeds");
  renderCart();
};

init().catch((error) => {
  Object.values(grids).forEach((grid) => {
    setEmpty(grid, "Firebase connection failed. Check config and Firestore setup.");
  });
  console.error(error);
});
