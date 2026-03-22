(() => {
  const API_BASE = "http://localhost:8080";

  function setToken(token) {
    if (token) localStorage.setItem("token", token);
    else localStorage.removeItem("token");
  }

  function getToken() {
    return localStorage.getItem("token");
  }

  function isLoggedIn() {
    return Boolean(getToken());
  }

  function requireAuth(redirectTo = "login.html") {
    if (!isLoggedIn()) {
      window.location.href = redirectTo;
      return false;
    }
    return true;
  }

  function qs(sel, root = document) {
    return root.querySelector(sel);
  }

  function qsa(sel, root = document) {
    return Array.from(root.querySelectorAll(sel));
  }

  function money(n) {
    const x = Number(n ?? 0);
    return "₹" + x.toFixed(2);
  }

  function safeJsonParse(s, fallback) {
    try {
      return JSON.parse(s);
    } catch {
      return fallback;
    }
  }

  function getLiked() {
    return safeJsonParse(localStorage.getItem("likedProducts") || "[]", []);
  }

  function setLiked(items) {
    localStorage.setItem("likedProducts", JSON.stringify(items || []));
  }

  function toggleLiked(product) {
    const liked = getLiked();
    const id = product?.id;
    const idx = liked.findIndex((p) => p?.id === id);
    if (idx >= 0) liked.splice(idx, 1);
    else liked.unshift(product);
    setLiked(liked);
    return liked;
  }

  function toast(title, msg, type = "ok", ttlMs = 2800) {
  let wrap = document.querySelector(".toast-wrap");
  if (!wrap) {
    wrap = document.createElement("div");
    wrap.className = "toast-wrap";
    document.body.appendChild(wrap);
  }

  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.innerHTML = `<div class="title"></div><div class="msg"></div>`;
  el.querySelector(".title").textContent = title;
  el.querySelector(".msg").textContent = msg || "";
  wrap.appendChild(el);

  window.setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateX(6px)";
    el.style.transition = "opacity .2s ease, transform .2s ease";
    window.setTimeout(() => el.remove(), 240);
  }, ttlMs);
  }

  async function apiFetch(path, method = "GET", body) {
    const url = `${API_BASE}${path}`;
    const headers = { "Content-Type": "application/json" };
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    console.log("Runique API →", method, url, body ?? null);

    let res;
    try {
      res = await fetch(url, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch (networkErr) {
      console.error("Runique API network error:", networkErr);
      throw new Error("Unable to connect to backend API. Please ensure http://localhost:8080 is running.");
    }

    const ct = res.headers.get("content-type") || "";
    const isJson = ct.includes("application/json");
    const data = isJson ? await res.json().catch(() => null) : await res.text().catch(() => "");

    console.log("Runique API ←", res.status, url, data);

    if (!res.ok) {
      const message =
        typeof data === "string"
          ? data
          : data?.message || data?.error || `Request failed (${res.status})`;
      const err = new Error(message);
      err.status = res.status;
      err.data = data;
      throw err;
    }

    return data;
  }

  async function getMe(force = false) {
    const key = "runique_me_cache";
    if (!force) {
      const cached = safeJsonParse(localStorage.getItem(key) || "null", null);
      if (cached && cached.username) return cached;
    }
    const me = await apiFetch("/api/users/me", "GET");
    if (me && me.username) {
      localStorage.setItem(key, JSON.stringify(me));
    }
    return me;
  }

  window.PinkCart = window.PinkCart || {};
  window.PinkCart.API_BASE = API_BASE;
  window.PinkCart.setToken = setToken;
  window.PinkCart.getToken = getToken;
  window.PinkCart.isLoggedIn = isLoggedIn;
  window.PinkCart.requireAuth = requireAuth;
  window.PinkCart.qs = qs;
  window.PinkCart.qsa = qsa;
  window.PinkCart.money = money;
  window.PinkCart.getLiked = getLiked;
  window.PinkCart.setLiked = setLiked;
  window.PinkCart.toggleLiked = toggleLiked;
  window.PinkCart.toast = toast;
  window.PinkCart.apiFetch = apiFetch;
  window.PinkCart.getMe = getMe;
})();

