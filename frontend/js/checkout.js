function guessItemMeta(item) {
  const name = item?.productName || item?.name || `Product ${item?.productId ?? ""}`.trim();
  const price = item?.price ?? item?.productPrice ?? item?.amount ?? 0;
  const qty = item?.quantity ?? item?.qty ?? 1;
  const productId = item?.productId ?? item?.id;
  const imageUrl =
    item?.imageUrl ||
    item?.image ||
    `https://picsum.photos/seed/${encodeURIComponent(name || productId || "checkout")}/240/240`;
  return { name, price, qty, productId, imageUrl };
}

function openModal(id) {
  const m = qs(id);
  if (m) {
    m.classList.add("open");
    m.setAttribute("aria-hidden", "false");
  }
}

function setLoading(btn, loading) {
  if (!btn) return;
  btn.disabled = loading;
  btn.dataset.label = btn.dataset.label || btn.textContent;
  btn.innerHTML = loading ? `<span class="spinner"></span> Processing...` : btn.dataset.label;
}

function initCheckout() {
  const { apiFetch, money, qs, toast, requireAuth } = window.PinkCart;
  if (!requireAuth()) return;

  const summary = qs("#summary");
  const empty = qs("#empty");
  const totalEl = qs("#total");
  const placeBtn = qs("#placeBtn");
  const addressSelect = qs("#addressSelect");

  let cachedItems = [];
  let total = 0;
  let selectedAddress = "";

  async function loadAddresses() {
    if (!addressSelect) return;
    try {
      // Use dedicated addresses endpoint. Fallback to /me if needed.
      let addresses = [];
      try {
        const me = await apiFetch("/api/users/me", "GET");
        const username = me?.username;
        if (username) {
          addresses = await apiFetch(`/api/users/${encodeURIComponent(username)}/addresses`, "GET");
        } else if (me?.address) {
          addresses = [me.address];
        }
      } catch {
        const me = await apiFetch("/api/users/me", "GET");
        addresses = me?.address ? [me.address] : [];
      }

      addressSelect.innerHTML = `<option value="">Select delivery address</option>`;
      (addresses || []).forEach((addr) => {
        const opt = document.createElement("option");
        opt.value = addr;
        opt.textContent = addr;
        addressSelect.appendChild(opt);
      });
      if ((addresses || []).length === 0) {
        const def = document.createElement("option");
        def.value = "Default delivery address";
        def.textContent = "Default delivery address";
        addressSelect.appendChild(def);
      }
    } catch (err) {
      // Non-fatal for checkout; user can still proceed but address will be empty.
      console.warn("Failed to load addresses", err);
    }
  }

  async function loadCart() {
    summary.innerHTML = `<div class="muted center" style="padding:18px;"><span class="spinner"></span> Loading cart...</div>`;
    empty.style.display = "none";
    try {
      const items = await apiFetch("/api/cart", "GET");
      cachedItems = items || [];
      summary.innerHTML = "";
      total = 0;

      cachedItems.forEach((it) => {
        const meta = guessItemMeta(it);
        total += Number(meta.price || 0) * Number(meta.qty || 1);

        const row = document.createElement("div");
        row.className = "item";
        row.innerHTML = `
          <div class="left">
            <img class="thumb" alt="item" />
            <div style="min-width:0">
              <h4></h4>
              <div class="sub"></div>
            </div>
          </div>
          <div class="right">
            <span class="pill">Qty: <strong style="margin-left:6px;">${meta.qty}</strong></span>
            <span class="pill">${money(meta.price)}</span>
          </div>
        `;
        row.querySelector("h4").textContent = meta.name;
        row.querySelector(".sub").textContent = `productId: ${meta.productId}`;
        row.querySelector("img").src = meta.imageUrl;
        summary.appendChild(row);
      });

      totalEl.textContent = money(total);
      empty.style.display = cachedItems.length === 0 ? "grid" : "none";
    } catch (err) {
      summary.innerHTML = "";
      empty.style.display = "grid";
      empty.textContent = err.message || "Failed to load cart.";
      toast("Checkout", err.message || "Failed to load cart", "bad");
    }
  }

  placeBtn?.addEventListener("click", () => {
    if (cachedItems.length === 0) {
      toast("Empty cart", "Add items before checkout.", "warn");
      return;
    }

    const addrVal = addressSelect?.value || "";
    if (!addrVal) {
      toast("Select address", "Please choose a delivery address before placing the order.", "warn");
      return;
    }

    // Store cart + address and redirect to payment page
    try {
      sessionStorage.setItem("runique_checkout_cart", JSON.stringify(cachedItems));
      sessionStorage.setItem("runique_checkout_address", addrVal);
      window.location.href = "payment.html";
    } catch (e) {
      toast("Error", "Could not proceed to payment.", "bad");
    }
  });

      loadAddresses();
      // Ensure at least one address option for Order Now
      if (addressSelect && addressSelect.options.length <= 1) {
        const opt = document.createElement("option");
        opt.value = "Default delivery address";
        opt.textContent = "Default delivery address";
        addressSelect.appendChild(opt);
      }
  loadCart();
}

window.PinkCart = window.PinkCart || {};
window.PinkCart.initCheckout = initCheckout;

