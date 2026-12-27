/* Blush & Bloom — catalog, bag and WhatsApp ordering */
(function () {
  "use strict";

  const WHATSAPP_NUMBER = "2348101147761";
  const STORAGE_KEY = "blush-bloom-bag-v1";

  // Edit this catalog to update the boutique's products and prices.
  const PRODUCTS = [
    {
      id: "rose-vase",
      name: "Blush Peony Vase",
      category: "home",
      categoryLabel: "Home Decor",
      price: 18500,
      image: "images/product-rose-vase.jpg",
      description: "A soft floral centrepiece with a candlelit finish.",
      badge: "Bestseller"
    },
    {
      id: "rose-candle",
      name: "Rose Taper Candle",
      category: "home",
      categoryLabel: "Home Decor",
      price: 9500,
      image: "images/product-rose-candle.jpg",
      description: "A gentle blush glow for quiet evenings.",
      badge: "New"
    },
    {
      id: "champagne-necklace",
      name: "Champagne Chain Necklace",
      category: "jewelry",
      categoryLabel: "Jewelry",
      price: 14000,
      image: "images/product-necklace.jpg",
      description: "A delicate gold-tone chain for everyday polish.",
      badge: "Curated"
    },
    {
      id: "sculpted-earrings",
      name: "Sculpted Gold Hoops",
      category: "jewelry",
      categoryLabel: "Jewelry",
      price: 11500,
      image: "images/product-earrings.jpg",
      description: "Statement earrings with a soft, modern shape.",
      badge: "Popular"
    },
    {
      id: "satin-scrunchies",
      name: "Satin Scrunchie Set",
      category: "accessories",
      categoryLabel: "Feminine Accessories",
      price: 6500,
      image: "images/product-scrunchies.jpg",
      description: "Soft satin curls in blush and ivory tones.",
      badge: "Little luxury"
    },
    {
      id: "rose-handbag",
      name: "Rose Mini Handbag",
      category: "accessories",
      categoryLabel: "Feminine Accessories",
      price: 22000,
      image: "images/product-handbag.jpg",
      description: "A compact bag for your everyday essentials.",
      badge: "New"
    },
    {
      id: "blush-midi-dress",
      name: "Blush Sparkle Midi Dress",
      category: "clothing",
      categoryLabel: "Clothing",
      price: 28000,
      image: "images/product-midi-dress.jpg",
      description: "An elegant midi look made for special moments.",
      badge: "Bestseller"
    },
    {
      id: "rose-ruffle-top",
      name: "Rose Ruffle Top",
      category: "clothing",
      categoryLabel: "Clothing",
      price: 16500,
      image: "images/product-ruffle-top.jpg",
      description: "A romantic ruffle with an effortless finish.",
      badge: "Curated"
    }
  ];

  const bagIcon = '<svg class="bag-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>';
  const plusIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

  let bag = loadBag();
  let toastTimer;
  let lastFocusedElement;

  function formatPrice(value) {
    return "₦" + Number(value).toLocaleString("en-NG");
  }

  function getProduct(id) {
    return PRODUCTS.find(function (product) {
      return product.id === id;
    });
  }

  function loadBag() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (!Array.isArray(saved)) return [];
      return saved.filter(function (item) {
        return item && getProduct(item.id) && Number(item.quantity) > 0;
      }).map(function (item) {
        return { id: item.id, quantity: Math.min(99, Math.max(1, Number(item.quantity))) };
      });
    } catch (error) {
      return [];
    }
  }

  function saveBag() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bag));
    } catch (error) {
      // The bag still works for this visit if storage is unavailable.
    }
  }

  function productCard(product) {
    return `
      <article class="product-card" data-product-card data-category="${product.category}">
        <div class="product-image-wrap">
          <img class="product-image" src="${product.image}" alt="${product.name}" loading="lazy">
          <span class="product-badge">${product.badge}</span>
        </div>
        <div class="product-info">
          <p class="product-category">${product.categoryLabel}</p>
          <h3>${product.name}</h3>
          <p class="product-description">${product.description}</p>
          <p class="product-price">${formatPrice(product.price)}</p>
          <button class="add-button" type="button" data-add-product="${product.id}" aria-label="Add ${product.name} to bag">
            ${bagIcon} Add to bag
          </button>
        </div>
      </article>`;
  }

  function renderProductGrids() {
    document.querySelectorAll("[data-product-grid]").forEach(function (grid) {
      grid.innerHTML = PRODUCTS.map(productCard).join("");
    });
    document.querySelectorAll("[data-featured-grid]").forEach(function (grid) {
      grid.innerHTML = PRODUCTS.slice(0, 4).map(productCard).join("");
    });
  }

  function ensureBagUi() {
    if (document.getElementById("bag-overlay")) return;

    const overlay = document.createElement("div");
    overlay.id = "bag-overlay";
    overlay.className = "bag-overlay";
    overlay.setAttribute("aria-hidden", "true");
    overlay.innerHTML = `
      <aside class="bag-drawer" role="dialog" aria-modal="true" aria-labelledby="bag-title">
        <div class="bag-header">
          <h2 id="bag-title">Your bag</h2>
          <button class="close-button" type="button" data-close-bag aria-label="Close bag">×</button>
        </div>
        <div class="bag-items" id="bag-items"></div>
        <div class="bag-summary" id="bag-summary"></div>
      </aside>`;
    document.body.appendChild(overlay);

    const toast = document.createElement("div");
    toast.id="toast";
    toast.className = "toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
  }

  function bagItemMarkup(item) {
    const product = getProduct(item.id);
    return `
      <div class="bag-item">
        <img class="bag-item-image" src="${product.image}" alt="${product.name}">
        <div>
          <h3>${product.name}</h3>
          <p class="bag-item-price">${formatPrice(product.price)}</p>
          <div class="qty-control" aria-label="Quantity for ${product.name}">
            <button type="button" data-bag-action="decrease" data-id="${product.id}" aria-label="Decrease quantity">−</button>
            <span>${item.quantity}</span>
            <button type="button" data-bag-action="increase" data-id="${product.id}" aria-label="Increase quantity">+</button>
          </div>
        </div>
        <button class="remove-item" type="button" data-bag-action="remove" data-id="${product.id}">Remove</button>
      </div>`;
  }

  function renderBag() {
    const itemsContainer = document.getElementById("bag-items");
    const summaryContainer = document.getElementById("bag-summary");
    if (!itemsContainer || !summaryContainer) return;

    const totalQuantity = bag.reduce(function (total, item) {
      return total + item.quantity;
    }, 0);
    const totalPrice = bag.reduce(function (total, item) {
      const product = getProduct(item.id);
      return total + (product ? product.price * item.quantity : 0);
    }, 0);

    document.querySelectorAll("[data-bag-count]").forEach(function (count) {
      count.textContent = totalQuantity;
      count.setAttribute("aria-label", totalQuantity + " items in bag");
    });

    if (!bag.length) {
      itemsContainer.innerHTML = `
        <div class="bag-empty">
          <h3>Your bag is waiting.</h3>
          <p>Fill it with something beautiful.</p>
          <a class="text-link" href="products.html">Explore the collection</a>
        </div>`;
      summaryContainer.innerHTML = `
        <div class="bag-actions">
          <a class="button button-primary" href="products.html">Shop the collection</a>
        </div>`;
      return;
    }

    itemsContainer.innerHTML = bag.map(bagItemMarkup).join("");
    summaryContainer.innerHTML = `
      <div class="bag-total-row">
        <span>Total</span>
        <strong>${formatPrice(totalPrice)}</strong>
      </div>
      <div class="bag-actions">
        <button class="button button-whatsapp" type="button" data-order-whatsapp>Order on WhatsApp</button>
        <button class="button button-secondary" type="button" data-close-bag>Continue shopping</button>
      </div>
      <p class="bag-note">You’ll review your order with us on WhatsApp.</p>`;
  }

  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add("is-visible");
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 3200);
  }

  function openBag() {
    const overlay = document.getElementById("bag-overlay");
    if (!overlay) return;
    lastFocusedElement = document.activeElement;
    renderBag();
    overlay.classList.add("is-open");
    overlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("bag-open");
    const closeButton = overlay.querySelector("[data-close-bag]");
    if (closeButton) closeButton.focus();
  }

  function closeBag() {
    const overlay = document.getElementById("bag-overlay");
    if (!overlay) return;
    overlay.classList.remove("is-open");
    overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("bag-open");
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
  }

  function addToBag(id) {
    const product = getProduct(id);
    if (!product) return;
    const existing = bag.find(function (item) {
      return item.id === id;
    });
    if (existing) {
      existing.quantity = Math.min(99, existing.quantity + 1);
    } else {
      bag.push({ id: id, quantity: 1 });
    }
    saveBag();
    renderBag();
    showToast(product.name + " added to your bag.");
  }

  function changeQuantity(id, action) {
    const item = bag.find(function (entry) {
      return entry.id === id;
    });
    if (!item) return;
    if (action === "increase") item.quantity = Math.min(99, item.quantity + 1);
    if (action === "decrease") item.quantity -= 1;
    if (action === "remove" || item.quantity <= 0) {
      bag = bag.filter(function (entry) {
        return entry.id !== id;
      });
    }
    saveBag();
    renderBag();
  }

  function orderOnWhatsApp() {
    if (!bag.length) {
      showToast("Your bag is empty. Add a little something first.");
      return;
    }
    const lines = ["Hello Blush & Bloom! I’d like to order:"];
    let total = 0;
    bag.forEach(function (item) {
      const product = getProduct(item.id);
      if (!product) return;
      const itemTotal = product.price * item.quantity;
      total += itemTotal;
      lines.push("• " + product.name + " × " + item.quantity + " — " + formatPrice(itemTotal));
    });
    lines.push("Total: " + formatPrice(total));
    lines.push("Please confirm availability and delivery details.");
    const url = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(lines.join("\n"));
    const newWindow = window.open(url, "_blank");
    if (newWindow) newWindow.opener = null;
  }

  function initFilters() {
    const buttons = Array.from(document.querySelectorAll("[data-filter]"));
    if (!buttons.length) return;
    const cards = Array.from(document.querySelectorAll("[data-product-card]"));
    const count = document.querySelector("[data-product-count]");
    const noResults = document.querySelector("[data-no-results]");

    function applyFilter(category, updateUrl) {
      let visible = 0;
      cards.forEach(function (card) {
        const show = category === "all" || card.dataset.category === category;
        card.hidden = !show;
        if (show) visible += 1;
      });
      buttons.forEach(function (button) {
        const active = button.dataset.filter === category;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
      });
      if (count) count.textContent = visible + (visible === 1 ? " piece" : " pieces");
      if (noResults) noResults.classList.toggle("is-visible", visible === 0);
      if (updateUrl) {
        try {
          const url = new URL(window.location.href);
          if (category === "all") url.searchParams.delete("category");
          else url.searchParams.set("category", category);
          window.history.replaceState({}, "", url);
        } catch (error) {
          // Filtering still works when the page is opened directly from disk.
        }
      }
    }

    buttons.forEach(function (button) {
      button.addEventListener("click", function () {
        applyFilter(button.dataset.filter, true);
      });
    });

    const requested = new URLSearchParams(window.location.search).get("category") || "all";
    const valid = buttons.some(function (button) {
      return button.dataset.filter === requested;
    });
    applyFilter(valid ? requested : "all", false);
  }

  function initNavigation() {
    const header = document.querySelector(".site-header");
    const toggle = document.querySelector("[data-menu-toggle]");
    if (!header || !toggle) return;
    toggle.addEventListener("click", function () {
      const open = header.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.querySelectorAll(".nav-link").forEach(function (link) {
      link.addEventListener("click", function () {
        header.classList.remove("nav-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  function initHeroSlider() {
    const slider = document.querySelector("[data-hero-slider]");
    if (!slider) return;

    const track = slider.querySelector("[data-hero-track]");
    const slides = Array.from(slider.querySelectorAll(".hero-slide"));
    const dots = Array.from(slider.querySelectorAll("[data-hero-slide]"));
    const previousButton = slider.querySelector("[data-hero-prev]");
    const nextButton = slider.querySelector("[data-hero-next]");
    if (!track || slides.length < 2 || dots.length !== slides.length) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let activeIndex = 0;
    let autoplayTimer;

    function showSlide(index) {
      activeIndex = (index + slides.length) % slides.length;
      track.style.transform = "translateX(-" + (activeIndex * 100) + "%)";
      slides.forEach(function (slide, slideIndex) {
        const inactive = slideIndex !== activeIndex;
        slide.setAttribute("aria-hidden", inactive ? "true" : "false");
        slide.inert = inactive;
      });
      dots.forEach(function (dot, dotIndex) {
        const active = dotIndex === activeIndex;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-current", active ? "true" : "false");
      });
    }

    function stopAutoplay() {
      window.clearInterval(autoplayTimer);
      autoplayTimer = undefined;
    }

    function startAutoplay() {
      if (reducedMotion || document.hidden || autoplayTimer) return;
      autoplayTimer = window.setInterval(function () {
        showSlide(activeIndex + 1);
      }, 6000);
    }

    if (previousButton) {
      previousButton.addEventListener("click", function () {
        showSlide(activeIndex - 1);
      });
    }
    if (nextButton) {
      nextButton.addEventListener("click", function () {
        showSlide(activeIndex + 1);
      });
    }
    dots.forEach(function (dot) {
      dot.addEventListener("click", function () {
        showSlide(Number(dot.dataset.heroSlide));
      });
    });

    slider.addEventListener("mouseenter", stopAutoplay);
    slider.addEventListener("mouseleave", startAutoplay);
    slider.addEventListener("focusin", stopAutoplay);
    slider.addEventListener("focusout", function (event) {
      if (!slider.contains(event.relatedTarget)) startAutoplay();
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stopAutoplay();
      else startAutoplay();
    });

    showSlide(0);
    startAutoplay();
  }

  function initContactForm() {
    const form = document.getElementById("whatsapp-contact-form");
    if (!form) return;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const name = document.getElementById("contact-name").value.trim();
      const message = document.getElementById("contact-message").value.trim();
      const text = "Hello Blush & Bloom! My name is " + name + ".\n\n" + message;
      const url = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(text);
      const newWindow = window.open(url, "_blank");
      if (newWindow) newWindow.opener = null;
    });
  }

  function init() {
    renderProductGrids();
    ensureBagUi();
    renderBag();
    initNavigation();
    initHeroSlider();
    initFilters();
    initContactForm();

    document.querySelectorAll("[data-open-bag]").forEach(function (button) {
      button.addEventListener("click", openBag);
    });
    // Use event delegation so rendered product and bag controls stay in sync.
    document.addEventListener("click", function (event) {
      const addButton = event.target.closest("[data-add-product]");
      if (addButton) {
        addToBag(addButton.dataset.addProduct);
        return;
      }
      const bagAction = event.target.closest("[data-bag-action]");
      if (bagAction) {
        changeQuantity(bagAction.dataset.id, bagAction.dataset.bagAction);
        return;
      }
      if (event.target.closest("[data-order-whatsapp]")) {
        orderOnWhatsApp();
        return;
      }
      if (event.target.closest("[data-close-bag]")) {
        closeBag();
      }
    });

    const overlay = document.getElementById("bag-overlay");
    if (overlay) {
      overlay.addEventListener("click", function (event) {
        if (event.target === overlay) closeBag();
      });
    }

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeBag();
        const header = document.querySelector(".site-header");
        const toggle = document.querySelector("[data-menu-toggle]");
        if (header) header.classList.remove("nav-open");
        if (toggle) toggle.setAttribute("aria-expanded", "false");
      }
    });

    document.querySelectorAll("[data-year]").forEach(function (element) {
      element.textContent = new Date().getFullYear();
    });
  }

  init();
})();
