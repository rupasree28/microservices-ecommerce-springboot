function initNotifications() {
  const { apiFetch, qs, toast, getMe } = window.PinkCart;
  if (!getMe) return;

  const bell = qs("#notifBell");
  const dropdown = qs("#notifDropdown");
  const countEl = qs("#notifCount");

  async function loadUnreadCount() {
    try {
      const me = await getMe();
      const username = me?.username || me?.userId;
      if (!username) return;
      const data = await apiFetch(`/api/notify/${encodeURIComponent(username)}/unread-count`, "GET");
      const count = data?.count ?? 0;
      if (countEl) {
        countEl.textContent = count > 99 ? "99+" : count;
        countEl.style.display = count > 0 ? "flex" : "none";
      }
    } catch (e) {
      if (countEl) countEl.style.display = "none";
    }
  }

  async function loadList() {
    try {
      const me = await getMe();
      const username = me?.username || me?.userId;
      if (!username) return;
      const list = await apiFetch(`/api/notify/${encodeURIComponent(username)}`, "GET");
      const ul = dropdown?.querySelector("ul");
      if (!ul) return;
      ul.innerHTML = "";
      (list || []).slice(0, 10).forEach((n) => {
        const li = document.createElement("li");
        li.className = n.read ? "" : "unread";
        li.innerHTML = `<span class="msg">${n.message || ""}</span><span class="time">${formatTime(n.createdAt)}</span>`;
        ul.appendChild(li);
      });
      if ((list || []).length === 0) {
        ul.innerHTML = "<li class='muted'>No notifications yet</li>";
      }
      loadUnreadCount();
    } catch (e) {
      const ul = dropdown?.querySelector("ul");
      if (ul) ul.innerHTML = "<li class='muted'>Failed to load</li>";
    }
  }

  function formatTime(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    const now = new Date();
    const diff = now - d;
    if (diff < 60000) return "Just now";
    if (diff < 3600000) return Math.floor(diff / 60000) + "m ago";
    if (diff < 86400000) return Math.floor(diff / 3600000) + "h ago";
    return d.toLocaleDateString();
  }

  if (bell) {
    bell.addEventListener("click", (e) => {
      e.stopPropagation();
      dropdown?.classList.toggle("open");
      if (dropdown?.classList.contains("open")) loadList();
    });
  }
  document.addEventListener("click", () => dropdown?.classList.remove("open"));
  loadUnreadCount();
}

window.PinkCart = window.PinkCart || {};
window.PinkCart.initNotifications = initNotifications;
