function setLoading(btn, loading) {
  if (!btn) return;
  btn.disabled = loading;
  btn.dataset.label = btn.dataset.label || btn.textContent;
  btn.textContent = loading ? "Saving..." : btn.dataset.label;
}

function initProfile() {
  const { apiFetch, qs, toast, requireAuth, setToken } = window.PinkCart;
  if (!requireAuth()) return;

  const nameEl = qs("#uName");
  const emailEl = qs("#uEmail");
  const phoneEl = qs("#uPhone");
  const addrEl = qs("#uAddress");
  const saveBtn = qs("#saveProfileBtn");
  const logoutBtn = qs("#logoutProfileBtn");
  const addrList = qs("#addrList");

  async function loadProfile() {
    try {
      const me = await apiFetch("/api/users/me", "GET");
      if (me) {
        if (nameEl) nameEl.value = me.name || "";
        if (emailEl) emailEl.value = me.email || "";
        if (phoneEl) phoneEl.value = me.phone || "";
        if (addrEl) addrEl.value = me.address || "";
      }

      addrList.innerHTML = "";
      const addr = me?.address;
      if (addr) {
        const row = document.createElement("div");
        row.className = "item";
        row.innerHTML = `
          <div class="left">
            <div class="thumb" style="width:40px; height:40px;"></div>
            <div style="min-width:0">
              <h4 style="margin:0;">Primary address</h4>
              <div class="sub"></div>
            </div>
          </div>
        `;
        row.querySelector(".sub").textContent = addr;
        addrList.appendChild(row);
      }
    } catch (err) {
      toast("Profile", err.message || "Failed to load profile.", "bad");
    }
  }

  saveBtn?.addEventListener("click", async () => {
    setLoading(saveBtn, true);
    try {
      await apiFetch("/api/users/me", "PUT", {
        name: nameEl?.value || "",
        email: emailEl?.value || "",
        phone: phoneEl?.value || "",
        address: addrEl?.value || "",
      });
      toast("Saved", "Profile updated.", "ok");
      loadProfile();
    } catch (err) {
      toast("Profile", err.message || "Failed to save profile.", "bad", 3200);
    } finally {
      setLoading(saveBtn, false);
    }
  });

  logoutBtn?.addEventListener("click", () => {
    setToken(null);
    toast("Logged out", "You have been logged out.", "ok");
    window.location.href = "home.html";
  });

  loadProfile();
}

window.PinkCart = window.PinkCart || {};
window.PinkCart.initProfile = initProfile;

