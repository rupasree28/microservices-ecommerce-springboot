function autoDescription(product) {
  return `
${product.name} is one of the most reliable and stylish products in its category.

It is designed for modern users who expect performance, durability, and elegance in one package.

This product is built using high-quality materials that ensure long-lasting usage.

Its premium design makes it suitable for both casual and professional environments.

The performance is optimized to deliver smooth and efficient results every time.

Users will experience a balance between innovation and comfort.

The build quality reflects attention to detail and superior craftsmanship.

It integrates seamlessly into everyday workflows and lifestyles.

Whether for daily use or special occasions, it performs exceptionally well.

Its smart engineering allows consistent output across different use cases.

The ergonomic design ensures comfortable usage for long durations.

Customers appreciate its reliability and consistent quality standards.

The product offers excellent value for money in its category.

It combines aesthetics and functionality effortlessly.

Its popularity among users highlights its trusted reputation.

The design philosophy focuses on simplicity and performance.

It is tested across multiple scenarios for dependable performance.

Its versatility makes it suitable for a wide range of needs.

This product continues to stand out due to its durability and smart design.

Overall, ${product.name} is a great choice for anyone seeking quality and performance.
`;
}

function placeholderImage(product) {
  const seed = encodeURIComponent(product?.name || `p${product?.id || ""}`);
  return `https://picsum.photos/seed/${seed}/900/700`;
}

function initProduct() {
  const { apiFetch, qs, toast, getToken } = window.PinkCart;
  const id = new URLSearchParams(location.search).get("id");

  const wrap = qs("#wrap");
  const errEl = qs("#error");

  if (!id) {
    errEl.style.display = "grid";
    errEl.textContent = "Missing product id.";
    return;
  }

  async function load() {
    try {
      const p = await apiFetch(`/api/products/${encodeURIComponent(id)}`, "GET");
      const name = p?.name || p?.productName || `Product #${p?.id ?? id}`;
      const price = p?.price ?? 0;
      const rating = p?.rating ?? 4.5;
      const desc = (p?.description && String(p.description).trim().length > 0) ? p.description : autoDescription({ name });
      const img = p?.imageUrl || p?.image || placeholderImage({ id, name });

      qs("#pName").textContent = name;
      qs("#pPrice").textContent = window.PinkCart.money(price);
      qs("#pRating").textContent = Number(rating).toFixed(1);
      qs("#pDesc").textContent = desc;
      qs("#pImg").src = img;

      qs("#addBtn").addEventListener("click", async () => {
        if (!getToken()) {
          toast("Login required", "Please login to use cart.", "warn");
          window.location.href = "login.html";
          return;
        }
        try {
          await apiFetch("/api/cart/add", "POST", { productId: p.id, quantity: 1 });
          toast("Added to cart", `${name} added.`, "ok");
        } catch (e) {
          toast("Cart error", e.message || "Could not add to cart.", "bad");
        }
      });

      qs("#orderBtn").addEventListener("click", async () => {
        if (!getToken()) {
          toast("Login required", "Please login to place orders.", "warn");
          window.location.href = "login.html";
          return;
        }
        try {
          let addr = "Default delivery address";
          try {
            const me = await apiFetch("/api/users/me", "GET");
            const addrs = me?.address ? [me.address] : [];
            if (me?.username) {
              const list = await apiFetch(`/api/users/${encodeURIComponent(me.username)}/addresses`, "GET").catch(() => []);
              addr = (list && list[0]) || me?.address || addr;
            } else if (me?.address) addr = me.address;
          } catch (_) {}
          const cartItem = { productId: p.id, quantity: 1, productName: name, price };
          sessionStorage.setItem("runique_checkout_cart", JSON.stringify([cartItem]));
          sessionStorage.setItem("runique_checkout_address", addr);
          window.location.href = "payment.html";
        } catch (e) {
          toast("Error", e.message || "Could not proceed to payment.", "bad", 3600);
        }
      });
    } catch (e) {
      wrap.style.display = "none";
      errEl.style.display = "grid";
      errEl.textContent = e.message || "Failed to load product.";
      toast("Product", e.message || "Failed to load product.", "bad");
    }
  }

  load();
}

window.PinkCart = window.PinkCart || {};
window.PinkCart.initProduct = initProduct;

