function setLoading(btn, loading) {
  if (!btn) return;
  btn.disabled = loading;
  btn.dataset.label = btn.dataset.label || btn.textContent;
  btn.innerHTML = loading ? `<span class="spinner"></span> Please wait` : btn.dataset.label;
}

function bindLogin() {
  const { apiFetch, setToken, toast, qs } = window.PinkCart;
  const form = qs("#loginForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = qs("#loginBtn");
    setLoading(btn, true);

    const username = qs("#username").value.trim();
    const password = qs("#password").value;

    try {
      const res = await apiFetch("/api/auth/login", "POST", { username, password });
      if (!res?.token) throw new Error("Login succeeded but token missing");
      setToken(res.token);
      toast("Welcome back", "Logged in successfully.", "ok");
      window.location.href = "home.html";
    } catch (err) {
      toast("Login failed", err.message || "Invalid credentials.", "bad");
    } finally {
      setLoading(btn, false);
    }
  });
}

function bindRegister() {
  const { apiFetch, toast, qs } = window.PinkCart;
  const form = qs("#registerForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = qs("#registerBtn");
    setLoading(btn, true);

    const username = qs("#username").value.trim();
    const email = qs("#email").value.trim();
    const password = qs("#password").value;

    try {
      await apiFetch("/api/auth/register", "POST", { username, email, password });
      toast("Account created", "Now login to continue.", "ok");
      window.location.href = "login.html";
    } catch (err) {
      toast("Registration failed", err.message || "Please try again.", "bad");
    } finally {
      setLoading(btn, false);
    }
  });
}

window.PinkCart = window.PinkCart || {};
window.PinkCart.bindLogin = bindLogin;
window.PinkCart.bindRegister = bindRegister;

