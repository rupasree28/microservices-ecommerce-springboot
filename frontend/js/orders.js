function statusProgress(status) {
  const s = String(status || "PLACED").toUpperCase();
  if (s === "DELIVERED") return 100;
  if (s === "OUT_FOR_DELIVERY" || s === "ON_THE_WAY") return 80;
  if (s === "SHIPPED") return 66;
  if (s === "CONFIRMED") return 40;
  return 20; // PLACED or CANCELLED
}

function initOrders() {
  const { apiFetch, qs, toast, money, requireAuth } = window.PinkCart;
  if (!requireAuth()) return;

  const list = qs("#list");
  const empty = qs("#empty");
  const refreshBtn = qs("#refreshBtn");

  async function load() {
    list.innerHTML = `<div class="muted center" style="padding:18px;"><span class="spinner"></span> Loading orders...</div>`;
    empty.style.display = "none";
    try {
      const orders = await apiFetch("/api/orders/my", "GET");
      list.innerHTML = "";

      (orders || []).forEach((o) => {
        const rawStatus = o?.status ?? o?.orderStatus ?? "PLACED";
        const status = String(rawStatus).toUpperCase();
        const prog = statusProgress(status);
        const created = o?.createdAt ? String(o.createdAt).replace("T", " ") : "";
        const canCancel = status === "PLACED" || status === "CONFIRMED";

        const item = document.createElement("div");
        item.className = "item order-item";
        item.innerHTML = `
          <div class="left" style="min-width:0;">
            <div style="min-width:0;">
              <h4 style="margin:0;">${o?.productName ? o.productName : `Order #${o?.id ?? ""}`}</h4>
              <div class="sub">orderId: ${o?.id ?? ""} • qty: ${o?.quantity ?? ""} • productId: ${o?.productId ?? ""}</div>
              <div class="sub">${created}</div>
              <div class="timeline mt">
                <div class="tl-row">
                  <span class="tl-dot ${prog >= 33 ? "on" : ""}"></span>
                  <span class="tl-label">PLACED</span>
                  <span class="tl-line"></span>
                  <span class="tl-dot ${prog >= 40 ? "on" : ""}"></span>
                  <span class="tl-label">CONFIRMED</span>
                  <span class="tl-line"></span>
                  <span class="tl-dot ${prog >= 66 ? "on" : ""}"></span>
                  <span class="tl-label">SHIPPED</span>
                  <span class="tl-line"></span>
                  <span class="tl-dot ${prog >= 80 ? "on" : ""}"></span>
                  <span class="tl-label">OUT FOR DELIVERY</span>
                  <span class="tl-line"></span>
                  <span class="tl-dot ${prog >= 100 ? "on" : ""}"></span>
                  <span class="tl-label">DELIVERED</span>
                </div>
                <div class="progress">
                  <div class="bar" style="width:${prog}%"></div>
                </div>
              </div>
            </div>
          </div>
          <div class="right">
            <span class="pill">Status: <strong style="margin-left:6px;">${status}</strong></span>
            <span class="pill">Amount: <strong style="margin-left:6px;">${money(o?.totalAmount ?? 0)}</strong></span>
            <button class="btn btn-muted btn-sm track-btn" data-id="${o?.id ?? ""}">Track</button>
            ${canCancel ? `<button class="btn btn-danger btn-sm cancel-btn" data-id="${o?.id ?? ""}">Cancel</button>` : ""}
          </div>
        `;
        list.appendChild(item);
      });

      list.querySelectorAll(".track-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = btn.getAttribute("data-id");
          if (!id) return;
          try {
            const t = await apiFetch(`/api/orders/${id}/tracking`, "GET");
            const eta = t?.estimatedDelivery ? String(t.estimatedDelivery) : "N/A";
            const steps = (t?.timeline || []).join(" → ");
            toast(
              `Tracking ${t?.trackingId || ""}`,
              `Status: ${t?.status || "N/A"}\nETA: ${eta}\n${steps}`,
              "ok",
              4200
            );
          } catch (err) {
            toast("Tracking", err.message || "Failed to fetch tracking info.", "bad");
          }
        });
      });

      list.querySelectorAll(".cancel-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const id = btn.getAttribute("data-id");
          if (!id) return;
          try {
            await apiFetch(`/api/orders/${id}/cancel`, "PUT");
            toast("Cancelled", "Order cancelled successfully.", "ok");
            load();
          } catch (err) {
            toast("Cancel failed", err.message || "Could not cancel order.", "bad");
          }
        });
      });

      empty.style.display = (orders || []).length === 0 ? "grid" : "none";
    } catch (err) {
      list.innerHTML = "";
      empty.style.display = "grid";
      empty.textContent = err.message || "Failed to load orders.";
      toast("Orders", err.message || "Failed to load orders", "bad");
    }
  }

  refreshBtn?.addEventListener("click", load);
  load();
}

window.PinkCart = window.PinkCart || {};
window.PinkCart.initOrders = initOrders;

