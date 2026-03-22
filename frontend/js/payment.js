function guessItemMeta(item) {
  const name = item?.productName || item?.name || `Product ${item?.productId ?? ""}`.trim();
  const price = item?.price ?? item?.productPrice ?? item?.amount ?? 0;
  const qty = item?.quantity ?? item?.qty ?? 1;
  const productId = item?.productId ?? item?.id;
  return { name, price, qty, productId };
}

function initPayment() {
  const { apiFetch, money, qs, toast, requireAuth, getMe } = window.PinkCart;
  if (!requireAuth()) return;

  const summary = qs("#summary");
  const totalEl = qs("#total");
  const payBtn = qs("#payBtn");

  let cachedItems = [];
  let totalAmount = 0;
  let selectedAddress = "";

  function loadFromStorage() {
    try {
      const cartStr = sessionStorage.getItem("runique_checkout_cart");
      const addr = sessionStorage.getItem("runique_checkout_address") || "Default delivery address";
      if (!cartStr) {
        toast("Session expired", "Please add items and go to checkout.", "warn");
        setTimeout(() => { window.location.href = "checkout.html"; }, 1500);
        return;
      }
      cachedItems = JSON.parse(cartStr);
      selectedAddress = addr;
    } catch (e) {
      toast("Error", "Could not load checkout data.", "bad");
      setTimeout(() => { window.location.href = "checkout.html"; }, 1500);
      return;
    }

    summary.innerHTML = "";
    totalAmount = 0;
    (cachedItems || []).forEach((it) => {
      const meta = guessItemMeta(it);
      const lineTotal = Number(meta.price || 0) * Number(meta.qty || 1);
      totalAmount += lineTotal;
      const row = document.createElement("div");
      row.className = "item";
      row.innerHTML = `
        <div class="left"><h4 style="margin:0;">${meta.name}</h4><div class="sub">Qty: ${meta.qty} × ₹${Number(meta.price || 0).toFixed(2)}</div></div>
        <div class="right"><span class="pill">${money(lineTotal)}</span></div>
      `;
      summary.appendChild(row);
    });
    totalEl.textContent = money(totalAmount);
  }

  payBtn?.addEventListener("click", async (e) => {
    e.preventDefault();
    const card = qs("#cardInput")?.value?.trim();
    const pin = qs("#pinInput")?.value?.trim();
    if (!card || !pin) {
      toast("Fill details", "Enter card number and PIN (any fake values).", "warn");
      return;
    }

    payBtn.disabled = true;
    payBtn.innerHTML = `<span class="spinner"></span> Processing...`;

    try {
      const me = await getMe?.(true) || {};
      const userId = me?.id ?? 1;

      // 1. Fake payment (no real money) - POST /api/payments/process
      await apiFetch("/api/payments/process", "POST", {
        userId,
        amount: totalAmount,
        method: "CARD",
      });

      // 2. Create orders
      const orders = [];
      for (const it of cachedItems) {
        const meta = guessItemMeta(it);
        const order = await apiFetch("/api/orders/place", "POST", {
          productId: meta.productId,
          quantity: meta.qty,
          shippingAddressSnapshot: selectedAddress,
        });
        orders.push(order);
      }

      // 3. Record payment per order (for backend tracking)
      for (const o of orders) {
        const amt = o?.totalAmount ?? 0;
        if (amt > 0) {
          await apiFetch("/api/payments/pay", "POST", { orderId: o.id, amount: amt });
        }
      }

      // 4. Clear cart
      await apiFetch("/api/cart/clear", "DELETE");

      // 5. Clear session
      sessionStorage.removeItem("runique_checkout_cart");
      sessionStorage.removeItem("runique_checkout_address");

      // 6. Redirect to orders page
      window.location.href = "orders.html";
    } catch (err) {
      toast("Payment failed", err.message || "Could not complete payment.", "bad", 3600);
    } finally {
      payBtn.disabled = false;
      payBtn.textContent = "Pay";
    }
  });

  loadFromStorage();
}

window.PinkCart = window.PinkCart || {};
window.PinkCart.initPayment = initPayment;
