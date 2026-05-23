const $ = (selector, scope = document) => scope.querySelector(selector);
const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

const root = document.documentElement;
const savedTheme = localStorage.getItem("nova-theme");
if (savedTheme) root.dataset.theme = savedTheme;

window.addEventListener("load", () => {
  $(".loading-screen")?.classList.add("hide");
  drawCharts();
  animateCounters();
  buildCalendar();
  updateClock();
  setInterval(updateClock, 1000);
});

$$("[data-theme-toggle]").forEach((button) => {
  button.addEventListener("click", () => {
    const next = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = next;
    localStorage.setItem("nova-theme", next);
    drawCharts();
  });
});

$(".menu-toggle")?.addEventListener("click", () => {
  $(".nav-links")?.classList.toggle("open");
});

$$("[data-sidebar-toggle]").forEach((button) => {
  button.addEventListener("click", () => $(".sidebar")?.classList.toggle("open"));
});

$$(".side-group-toggle").forEach((button) => {
  button.addEventListener("click", () => button.closest(".side-group")?.classList.toggle("open"));
});

$$("[data-dropdown]").forEach((button) => {
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    const menu = document.getElementById(button.dataset.dropdown);
    $$(".dropdown.open").forEach((item) => item !== menu && item.classList.remove("open"));
    menu?.classList.toggle("open");
  });
});

document.addEventListener("click", () => {
  $$(".dropdown.open").forEach((item) => item.classList.remove("open"));
});

$$(".faq-item button").forEach((button) => {
  button.addEventListener("click", () => button.closest(".faq-item").classList.toggle("open"));
});

$$("[data-modal-open]").forEach((button) => {
  button.addEventListener("click", () => document.getElementById(button.dataset.modalOpen)?.classList.add("open"));
});

$$("[data-modal-close]").forEach((button) => {
  button.addEventListener("click", () => button.closest(".modal-backdrop")?.classList.remove("open"));
});

$$("form[data-validate]").forEach((form) => {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const invalid = $$("[required]", form).find((field) => !field.value.trim());
    if (invalid) {
      invalid.focus();
      showToast("Please complete the highlighted field.");
      return;
    }
    showToast(form.dataset.success || "Request submitted successfully.");
    form.reset();
  });
});

function animateCounters() {
  $$("[data-count]").forEach((counter) => {
    const target = Number(counter.dataset.count);
    const suffix = counter.dataset.suffix || "";
    const duration = 1300;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      counter.textContent = `${Math.round(target * eased).toLocaleString()}${suffix}`;
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

function drawCharts() {
  $$("canvas.mini-chart").forEach((canvas) => {
    const ctx = canvas.getContext("2d");
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const values = (canvas.dataset.values || "34,62,51,78,70,91").split(",").map(Number);
    const type = canvas.dataset.type || "line";
    const w = rect.width;
    const h = rect.height;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = getComputedStyle(root).getPropertyValue("--line");
    ctx.lineWidth = 1;
    for (let i = 0; i < 4; i += 1) {
      const y = 18 + i * ((h - 36) / 3);
      ctx.beginPath();
      ctx.moveTo(8, y);
      ctx.lineTo(w - 8, y);
      ctx.stroke();
    }

    const max = Math.max(...values, 100);
    const accent = getComputedStyle(root).getPropertyValue("--primary").trim();
    const secondary = getComputedStyle(root).getPropertyValue("--secondary").trim();
    const gradient = ctx.createLinearGradient(0, 0, w, 0);
    gradient.addColorStop(0, accent);
    gradient.addColorStop(1, secondary);

    if (type === "bar") {
      const gap = 12;
      const barW = (w - gap * (values.length + 1)) / values.length;
      values.forEach((value, index) => {
        const bh = (value / max) * (h - 38);
        const x = gap + index * (barW + gap);
        const y = h - bh - 14;
        ctx.fillStyle = gradient;
        roundRect(ctx, x, y, barW, bh, 8);
        ctx.fill();
      });
      return;
    }

    const points = values.map((value, index) => ({
      x: 12 + index * ((w - 24) / (values.length - 1)),
      y: h - 16 - (value / max) * (h - 38)
    }));
    ctx.beginPath();
    points.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.lineTo(w - 12, h - 14);
    ctx.lineTo(12, h - 14);
    ctx.closePath();
    const fill = ctx.createLinearGradient(0, 0, 0, h);
    fill.addColorStop(0, "rgba(45,226,230,0.28)");
    fill.addColorStop(1, "rgba(45,226,230,0)");
    ctx.fillStyle = fill;
    ctx.fill();
  });
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function showToast(message) {
  let stack = $(".toast-stack");
  if (!stack) {
    stack = document.createElement("div");
    stack.className = "toast-stack";
    document.body.appendChild(stack);
  }
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  stack.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}

function updateClock() {
  $$("[data-clock]").forEach((clock) => {
    clock.textContent = new Intl.DateTimeFormat([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    }).format(new Date());
  });
}

function buildCalendar() {
  $$("[data-calendar]").forEach((calendar) => {
    const today = new Date();
    const first = new Date(today.getFullYear(), today.getMonth(), 1);
    const days = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    const labels = ["S", "M", "T", "W", "T", "F", "S"];
    calendar.innerHTML = labels.map((d) => `<span><strong>${d}</strong></span>`).join("");
    for (let i = 0; i < first.getDay(); i += 1) calendar.insertAdjacentHTML("beforeend", "<span></span>");
    for (let day = 1; day <= days; day += 1) {
      calendar.insertAdjacentHTML("beforeend", `<span class="${day === today.getDate() ? "today" : ""}">${day}</span>`);
    }
  });
}

window.addEventListener("resize", drawCharts);