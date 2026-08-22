const root = document.documentElement;
const themeButton = document.querySelector("[data-theme-toggle]");
const navButton = document.querySelector(".nav-toggle");
const navigation = document.querySelector("#primary-navigation");

themeButton?.addEventListener("click", () => {
  const next = root.dataset.theme === "light" ? "dark" : "light";
  root.dataset.theme = next;
  localStorage.setItem("yb-theme", next);
});

navButton?.addEventListener("click", () => {
  const open = navButton.getAttribute("aria-expanded") === "true";
  navButton.setAttribute("aria-expanded", String(!open));
  navigation?.classList.toggle("is-open", !open);
});

navigation?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  navButton?.setAttribute("aria-expanded", "false");
  navigation.classList.remove("is-open");
}));

const filters = document.querySelectorAll("[data-case-filter]");
const cards = document.querySelectorAll("[data-case-card]");
filters.forEach(button => button.addEventListener("click", () => {
  const selected = button.dataset.caseFilter;
  filters.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
  cards.forEach(card => { card.hidden = selected !== "全部" && card.dataset.category !== selected; });
}));

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
if (!reducedMotion && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll("[data-reveal]").forEach(element => observer.observe(element));
} else {
  document.querySelectorAll("[data-reveal]").forEach(element => element.classList.add("is-visible"));
}
