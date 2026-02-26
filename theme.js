/* =========================
   THEME TOGGLE LOGIC
========================= */

// Check for saved theme preference or use default
const currentTheme = localStorage.getItem("theme") || "dark";
document.body.setAttribute("data-theme", currentTheme);

// Expose toggle function globally so rope.js can call it
window.toggleTheme = function () {
  const current = document.body.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";

  document.body.setAttribute("data-theme", next);
  localStorage.setItem("theme", next);

  // Dispatch a custom event in case other components need to know
  window.dispatchEvent(
    new CustomEvent("themeChanged", { detail: { theme: next } }),
  );
};

/* =========================
   CONTACT MODAL
========================= */

const contactModal = document.getElementById("contactModal");
const connectBtn = document.getElementById("connectBtn");
const closeBtn = document.querySelector(".close-btn"); // Fixed selector
const contactForm = document.querySelector("form"); // Fixed selector if id is missing

function openContact() {
  if (contactModal) contactModal.classList.add("active");
}

function closeContact() {
  if (contactModal) contactModal.classList.remove("active");
}

if (connectBtn) {
  connectBtn.addEventListener("click", openContact);
}

if (closeBtn) {
  closeBtn.addEventListener("click", closeContact);
}

// Close modal when clicking outside
if (contactModal) {
  contactModal.addEventListener("click", (e) => {
    if (e.target === contactModal) {
      closeContact();
    }
  });
}

// Form submit
if (contactForm) {
  contactForm.addEventListener("submit", (e) => {
    e.preventDefault();
    alert("Thank you for reaching out! I’ll get back to you soon.");
    closeContact();
  });
}

/* =========================
   SMOOTH SCROLL
========================= */

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const href = link.getAttribute("href");
    if (href === "#") return;
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  });
});

/* =========================
   ACTIVE NAV LINK ON SCROLL
========================= */

const sections = document.querySelectorAll("section");
const navLinks = document.querySelectorAll(".nav-link");

function highlightNavLink() {
  let currentSection = "";

  sections.forEach((section) => {
    const sectionTop = section.offsetTop;
    // Adjust offset based on navbar height
    if (window.scrollY >= sectionTop - 150) {
      currentSection = section.getAttribute("id");
    }
  });

  navLinks.forEach((link) => {
    link.classList.remove("active");
    if (link.getAttribute("href") === `#${currentSection}`) {
      link.classList.add("active");
    }
  });
}

window.addEventListener("scroll", highlightNavLink);

/* =========================
   NAVBAR BACKGROUND ON SCROLL
========================= */
window.addEventListener("scroll", () => {
  document.body.classList.toggle("scrolled", window.scrollY > 40);
});
