function setLoading(btn, loading) {
  if (!btn) return;
  btn.disabled = loading;
  btn.dataset.label = btn.dataset.label || btn.textContent;
  btn.innerHTML = loading ? `<span class="spinner"></span> Please wait` : btn.dataset.label;
}

function placeholderImage(name) {
  return `https://picsum.photos/seed/${encodeURIComponent(name || "seller")}/480/320`;
}

function initSeller() {
  const { apiFetch, qs, toast, requireAuth, money } = window.PinkCart;
  if (!requireAuth()) return;

  const sellerForm = qs("#sellerForm");
  const sellerBtn = qs("#sellerBtn");

  const productForm = qs("#productForm");
  const productBtn = qs("#productBtn");

  const myProductsBtn = qs("#myProductsBtn");
  const grid = qs("#grid");
  const empty = qs("#empty");

  sellerForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    setLoading(sellerBtn, true);
    try {
      const body = {
        storeName: qs("#storeName").value.trim(),
        email: qs("#sellerEmail").value.trim(),
        phone: qs("#sellerPhone").value.trim(),
        address: qs("#sellerAddress").value.trim(),
      };
      const res = await apiFetch("/api/sellers/register", "POST", body);
      toast("Seller registered", `Welcome ${res?.storeName || ""}`.trim() || "Seller profile created.", "ok");
    } catch (err) {
      toast("Seller error", err.message || "Could not register seller.", "bad");
    } finally {
      setLoading(sellerBtn, false);
    }
  });

  productForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    setLoading(productBtn, true);
    try {
      // Match backend fields where possible; extra fields are typically ignored by Jackson if not present.
      const category = qs("#pCategory").value;
      if (!category) {
        toast("Category required", "Please select a category for this product.", "warn");
        setLoading(productBtn, false);
        return;
      }
      const product = {
        name: qs("#pName").value.trim(),
        price: Number(qs("#pPrice").value),
        category,
        imageUrl: qs("#pImage").value.trim() || undefined,
        rating: qs("#pRating").value ? Number(qs("#pRating").value) : undefined,
        description: qs("#pDesc").value.trim() || undefined,
      };
      const created = await apiFetch("/api/products", "POST", product);
      toast("Product added", created?.name || "Product created.", "ok");
    } catch (err) {
      toast("Product error", err.message || "Could not add product.", "bad");
    } finally {
      setLoading(productBtn, false);
    }
  });

  async function loadMyProducts() {
    grid.innerHTML = `<div class="muted center" style="grid-column:1/-1; padding:18px;"><span class="spinner"></span> Loading...</div>`;
    empty.style.display = "none";
    try {
      // Backend may or may not have this endpoint yet. If missing, show an explanation.
      const products = await apiFetch("/api/products/seller", "GET");
      grid.innerHTML = "";
      (products || []).forEach((p) => {
        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = `
          <div class="img"><img alt="Product image"/></div>
          <h3></h3>
          <div class="meta">
            <div class="price"></div>
            <div class="pill">seller: <span class="sid" style="margin-left:6px;"></span></div>
          </div>
        `;
        card.querySelector("img").src = p?.imageUrl || placeholderImage(p?.name);
        card.querySelector("h3").textContent = p?.name || `Product #${p?.id}`;
        card.querySelector(".price").textContent = money(p?.price ?? 0);
        card.querySelector(".sid").textContent = (p?.sellerId || "").toString().slice(0, 18) || "me";
        grid.appendChild(card);
      });

      empty.style.display = (products || []).length === 0 ? "grid" : "none";
    } catch (err) {
      grid.innerHTML = "";
      empty.style.display = "grid";
      empty.textContent =
        err.status === 404
          ? "My Products endpoint not available yet (expected: GET /api/products/seller)."
          : err.message || "Failed to load products.";
      toast("My Products", empty.textContent, "warn", 3200);
    }
  }

  myProductsBtn?.addEventListener("click", loadMyProducts);
  loadMyProducts();
}

window.PinkCart = window.PinkCart || {};
window.PinkCart.initSeller = initSeller;

