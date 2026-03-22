function guessItemMeta(item) {
  const name = item?.productName || item?.name || `Product ${item?.productId ?? ""}`.trim();
  const price = item?.price ?? item?.productPrice ?? item?.amount ?? 0;
  const qty = item?.quantity ?? item?.qty ?? 1;
  const productId = item?.productId ?? item?.id;
  const imageUrl =
    item?.imageUrl ||
    item?.image ||
    `https://picsum.photos/seed/${encodeURIComponent(name || productId || "cart")}/240/240`;
  return { name, price, qty, productId, imageUrl };
}

function initCart() {
  const { apiFetch, money, qs, toast, requireAuth, getMe } = window.PinkCart;
  if (!requireAuth()) return;

  const list = qs("#list");
  const empty = qs("#empty");
  const totalEl = qs("#total");
  const clearBtn = qs("#clearBtn");
  let myUserId = null;

  async function ensureUserId() {
    if (myUserId) return myUserId;
    const me = await getMe?.();
    myUserId = me?.id || me?.userId || null;
    return myUserId;
  }

  async function load() {
    list.innerHTML = `<div class="muted center" style="padding:18px;"><span class="spinner"></span> Loading cart...</div>`;
    empty.style.display = "none";

    try {
      await ensureUserId();
      const items = await apiFetch("/api/cart", "GET");
      list.innerHTML = "";

      let total = 0;
      (items || []).forEach((it) => {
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
            <button class="btn btn-danger remove">Remove</button>
          </div>
        `;
        row.querySelector("h4").textContent = meta.name;
        row.querySelector(".sub").textContent = `productId: ${meta.productId}`;
        row.querySelector("img").src = meta.imageUrl;

        row.querySelector(".remove").addEventListener("click", async () => {
          try {
            if (!myUserId) {
              await ensureUserId();
            }
            if (!myUserId) {
              throw new Error("Unable to resolve userId for cart removal.");
            }
            // Fallback API if custom one has endpoint issues
            try {
              await apiFetch(`/api/cart/${encodeURIComponent(myUserId)}/items/${encodeURIComponent(meta.productId)}`, "DELETE");
            } catch (err) {
              if (err.status === 404) {
                 await apiFetch(`/api/cart/remove/${encodeURIComponent(meta.productId)}`, "DELETE");
              } else {
                 throw err;
              }
            }
            toast("Removed", "Item removed from cart.", "ok");
            load();
          } catch (err) {
            toast("Remove failed", err.message || "Could not remove item.", "bad");
          }
        });

        list.appendChild(row);
      });

      totalEl.textContent = money(total);
      empty.style.display = (items || []).length === 0 ? "grid" : "none";
    } catch (err) {
      list.innerHTML = "";
      empty.style.display = "grid";
      empty.textContent = err.message || "Failed to load cart.";
      toast("Cart", err.message || "Failed to load cart", "bad");
    }
  }

  clearBtn?.addEventListener("click", async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      // Use /clear (auth-based) to avoid userId mismatch with cart backend
      await apiFetch("/api/cart/clear", "DELETE");
      toast("Cleared", "Cart cleared.", "ok");
      load();
    } catch (err) {
      toast("Clear failed", err.message || "Could not clear cart.", "bad");
    }
  });

  load();
}

window.PinkCart = window.PinkCart || {};
window.PinkCart.initCart = initCart;

