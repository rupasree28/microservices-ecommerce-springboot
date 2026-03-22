function placeholderImage(product) {
  const seed = encodeURIComponent(product?.name || `p${product?.id || ""}`);
  return `https://picsum.photos/seed/${seed}/480/320`;
}

function productCard(product, { onAddToCart, onLike, onOrderNow, likedIds }) {
  const { money } = window.PinkCart;
  const id = product?.id;
  const name = product?.name || product?.productName || `Product #${id}`;
  const price = product?.price ?? product?.amount ?? 0;
  const rating = product?.rating ?? 4.5;
  const imgUrl = product?.imageUrl || product?.image || product?.img || placeholderImage(product);
  const isLiked = likedIds.has(id);

  const el = document.createElement("div");
  el.className = "card product-card";
  el.innerHTML = `
    <div class="img"><img class="product-img clickable" alt="Product image" /></div>
    <h3></h3>
    <div class="meta">
      <div class="price"></div>
      <div class="pill">⭐ <span class="rt"></span></div>
    </div>
    <div class="meta-secondary">
      <span class="delivery-estimate"></span>
      <span class="wishlist-icon" title="Add to wishlist">♡</span>
    </div>
    <div class="row">
      <button class="btn btn-primary btn-glow add">Add to Cart</button>
      <button class="btn btn-primary btn-glow order order-btn">Order Now</button>
      <button class="btn like">${isLiked ? "❤ Liked" : "♡ Like"}</button>
    </div>
  `;
  const img = el.querySelector("img");
  img.src = imgUrl;
  img.addEventListener("click", () => {
    window.location.href = `product.html?id=${encodeURIComponent(id)}`;
  });
  el.querySelector("h3").textContent = name;
  el.querySelector(".price").textContent = money(price);
  el.querySelector(".rt").textContent = Number(rating).toFixed(1);

  const deliveryLabel = el.querySelector(".delivery-estimate");
  if (deliveryLabel) {
    const today = new Date();
    const inDays = 3;
    const eta = new Date(today.getTime() + inDays * 24 * 60 * 60 * 1000);
    const day = eta.getDate().toString().padStart(2, "0");
    const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const month = monthNames[eta.getMonth()];
    deliveryLabel.textContent = `Delivery by ${day} ${month}`;
  }

  const heart = el.querySelector(".wishlist-icon");
  if (heart) {
    heart.textContent = isLiked ? "❤" : "♡";
    heart.addEventListener("click", () => {
      const updated = onLike(product);
      const nowLiked = updated.some((p) => p?.id === id);
      heart.textContent = nowLiked ? "❤" : "♡";
    });
  }

  el.querySelector(".add").addEventListener("click", () => onAddToCart(product));
  el.querySelector(".order").addEventListener("click", () => onOrderNow(product));
  el.querySelector(".like").addEventListener("click", (e) => {
    const liked = onLike(product);
    const nowLiked = liked.some((p) => p?.id === id);
    e.currentTarget.textContent = nowLiked ? "❤ Liked" : "♡ Like";
  });

  return el;
}

async function fetchProducts(opts) {
  const { apiFetch } = window.PinkCart;
  const keyword = typeof opts === "string" ? opts : opts?.keyword;
  const category = typeof opts === "object" ? opts?.category : undefined;

  const params = new URLSearchParams();
  if (keyword && keyword.trim().length > 0) {
    params.set("keyword", keyword.trim());
  }
  if (category) {
    params.set("category", category);
  }

  const qs = params.toString();
  const path = qs ? `/api/products?${qs}` : "/api/products";
  return await apiFetch(path, "GET");
}

function initHome() {
  const { getToken, setToken, toast, qs, getLiked, toggleLiked, apiFetch } = window.PinkCart;
  const token = getToken();
  const authState = qs("#authState");
  const hello = qs("#hello");

  if (token) {
    authState.textContent = "Logged in";
    hello.textContent = "Glow up your cart";
  } else {
    authState.textContent = "Guest mode";
    hello.textContent = "Discover & glow";
  }

  const logoutBtn = qs("#logoutBtn");
  if (logoutBtn) {
    logoutBtn.style.display = token ? "inline-flex" : "none";
    logoutBtn.addEventListener("click", () => {
      setToken(null);
      toast("Logged out", "You’re now browsing as guest.", "ok");
      window.location.reload();
    });
  }

  const grid = qs("#grid");
  const empty = qs("#empty");
  const count = qs("#productCount");
  const searchInput = qs("#searchInput");
  const refreshBtn = qs("#refreshBtn");
  const electronicsGrid = qs("#electronicsGrid");
  const cosmeticsGrid = qs("#cosmeticsGrid");
  const mobilesGrid = qs("#mobilesGrid");
  const categoriesBar = qs("#categoriesBar");

  let currentCategory = "";
  const urlCategory = new URLSearchParams(window.location.search).get("category");
  if (urlCategory) {
    currentCategory = urlCategory;
  }

  function syncCategoryUI() {
    if (!categoriesBar) return;
    const chips = categoriesBar.querySelectorAll(".category-chip");
    chips.forEach((chip) => {
      const c = chip.getAttribute("data-category") || "";
      if (!currentCategory && c === "") {
        chip.classList.add("active");
      } else if (c === currentCategory) {
        chip.classList.add("active");
      } else {
        chip.classList.remove("active");
      }
    });
  }

  categoriesBar?.addEventListener("click", (e) => {
    const btn = e.target.closest(".category-chip");
    if (!btn) return;
    const cat = btn.getAttribute("data-category") || "";
    currentCategory = cat;
    syncCategoryUI();
    const kw = searchInput?.value || "";
    render({ keyword: kw, category: currentCategory });
  });

  async function onOrderNow(prod) {
    if (!getToken()) {
      toast("Login required", "Please login to place orders.", "warn");
      window.location.href = "login.html";
      return;
    }
    try {
      let addr = "Default delivery address";
      try {
        const me = await apiFetch("/api/users/me", "GET");
        if (me?.username) {
          const list = await apiFetch(`/api/users/${encodeURIComponent(me.username)}/addresses`, "GET").catch(() => []);
          addr = (list && list[0]) || me?.address || addr;
        } else if (me?.address) addr = me.address;
      } catch (_) {}
      const cartItem = {
        productId: prod.id,
        quantity: 1,
        productName: prod?.name || prod?.productName || `Product #${prod?.id}`,
        price: prod?.price ?? 0,
      };
      sessionStorage.setItem("runique_checkout_cart", JSON.stringify([cartItem]));
      sessionStorage.setItem("runique_checkout_address", addr);
      window.location.href = "payment.html";
    } catch (err) {
      toast("Error", err.message || "Could not proceed to payment.", "bad", 3600);
    }
  }

  async function render(params) {
    const keyword = typeof params === "string" ? params : params?.keyword || "";
    const category = typeof params === "object" ? params?.category : currentCategory;

    grid.innerHTML = `<div class="muted center" style="grid-column: 1 / -1; padding:18px;"><span class="spinner"></span> Loading products...</div>`;
    empty.style.display = "none";

    try {
      const products = await fetchProducts({ keyword, category });
      const liked = getLiked();
      const likedIds = new Set(liked.map((p) => p?.id));

      grid.innerHTML = "";
      const list = products || [];

      list.forEach((p) => {
        const card = productCard(p, {
          likedIds,
          onLike: (prod) => {
            const updated = toggleLiked(prod);
            toast("Saved", "Updated your liked list.", "ok", 1400);
            return updated;
          },
          onAddToCart: async (prod) => {
            if (!getToken()) {
              toast("Login required", "Please login to use cart.", "warn");
              window.location.href = "login.html";
              return;
            }
            try {
              await apiFetch("/api/cart/add", "POST", {
                productId: prod.id,
                quantity: 1,
              });
              toast("Added to cart", `${prod.name || "Item"} added.`, "ok");
            } catch (err) {
              toast("Cart error", err.message || "Could not add to cart.", "bad");
            }
          },
          onOrderNow,
        });
        grid.appendChild(card);
      });

      const n = list.length;
      const suffix = category ? ` • Category: ${category}` : "";
      count.textContent = `${n} item${n === 1 ? "" : "s"} • API: /api/products${suffix}`;
      empty.style.display = n === 0 ? "grid" : "none";

      function populateSection(targetGrid, sectionCategory, limit = 8) {
        if (!targetGrid) return;
        targetGrid.innerHTML = "";
        const subset = list
          .filter((p) => String(p?.category || "").toLowerCase() === sectionCategory.toLowerCase())
          .slice(0, limit);
        subset.forEach((p) => {
          const card = productCard(p, {
            likedIds,
            onLike: (prod) => toggleLiked(prod),
            onAddToCart: async (prod) => {
              if (!getToken()) {
                toast("Login required", "Please login to use cart.", "warn");
                window.location.href = "login.html";
                return;
              }
              try {
                await apiFetch("/api/cart/add", "POST", {
                  productId: prod.id,
                  quantity: 1,
                });
                toast("Added to cart", `${prod.name || "Item"} added.`, "ok");
              } catch (err) {
                toast("Cart error", err.message || "Could not add to cart.", "bad");
              }
            },
            onOrderNow,
          });
          targetGrid.appendChild(card);
        });
      }

      populateSection(electronicsGrid, "Electronics");
      populateSection(cosmeticsGrid, "Cosmetics");
      populateSection(mobilesGrid, "Mobiles");
    } catch (err) {
      grid.innerHTML = "";
      empty.style.display = "grid";
      empty.textContent = err.message || "Failed to load products.";
      toast("Products", err.message || "Failed to load products", "bad");
    }
  }

  let t;
  searchInput?.addEventListener("input", () => {
    window.clearTimeout(t);
    t = window.setTimeout(() => render(searchInput.value), 320);
  });
  refreshBtn?.addEventListener("click", () => render({ keyword: searchInput?.value || "", category: currentCategory }));

  syncCategoryUI();
  render({ keyword: "", category: currentCategory });
}

function initLiked() {
  const { qs, getLiked, toggleLiked, apiFetch, toast } = window.PinkCart;
  const grid = qs("#grid");
  const empty = qs("#empty");
  const clearBtn = qs("#clearLikedBtn");

  function render() {
    const liked = getLiked();
    grid.innerHTML = "";
    const likedIds = new Set(liked.map((p) => p?.id));

    liked.forEach((p) => {
      const el = productCard(p, {
        likedIds,
        onLike: (prod) => toggleLiked(prod),
        onAddToCart: async (prod) => {
          try {
            await apiFetch("/api/cart/add", "POST", { productId: prod.id, quantity: 1 });
            toast("Added to cart", `${prod.name || "Item"} added.`, "ok");
          } catch (err) {
            toast("Cart error", err.message || "Could not add to cart.", "bad");
          }
        },
      });
      grid.appendChild(el);
    });

    empty.style.display = liked.length === 0 ? "grid" : "none";
  }

  clearBtn?.addEventListener("click", () => {
    localStorage.setItem("likedProducts", "[]");
    toast("Cleared", "Liked list cleared.", "ok");
    render();
  });

  render();
}

window.PinkCart = window.PinkCart || {};
window.PinkCart.initHome = initHome;
window.PinkCart.initLiked = initLiked;

