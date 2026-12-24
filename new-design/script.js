
/* =========================================
   VOXORA AI - PORTFOLIO JAVASCRIPT
========================================= */

/* 1. MOBILE NAVIGATION */

const menuBtn = document.getElementById("menuBtn");
const navLinks = document.getElementById("navLinks");

menuBtn.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", String(isOpen));
  menuBtn.textContent = isOpen ? "✕" : "☰";
});

document.querySelectorAll(".nav-links a").forEach(link => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.textContent = "☰";
  });
});

/* 2. ACTIVE NAVIGATION */

const sections = document.querySelectorAll("main section[id]");
const navItems = document.querySelectorAll(
  ".nav-links a:not(.nav-cta)"
);

const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      navItems.forEach(link => {
        link.classList.toggle(
          "active",
          link.getAttribute("href") === "#" + entry.target.id
        );
      });
    }
  });
}, {
  rootMargin: "-20% 0px -55% 0px"
});

sections.forEach(section => observer.observe(section));

/* 3. ESHA AI CHAT DEMO */

const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatMessages = document.getElementById("chatMessages");

const ESHA_API_URL =
  "https://voxora-ai-backend.lakshmiabhi0469.workers.dev/";

let chatBusy = false;

/* NEW: Conversation memory */

let chatHistory = [];

function addMessage(message, type) {
  const element = document.createElement("div");

  element.className = "message " + type;
  element.textContent = message;

  chatMessages.appendChild(element);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

chatForm.addEventListener("submit", async event => {
  event.preventDefault();

  const message = chatInput.value.trim();

  if (!message || chatBusy) return;

  addMessage(message, "user");

  chatInput.value = "";
  chatBusy = true;

  addMessage("Esha is thinking...", "bot");

  const loading = chatMessages.lastElementChild;

  try {
    const response = await fetch(ESHA_API_URL, {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        message: message,
        history: chatHistory.slice(-20)
      })
    });

    if (!response.ok) {
      throw new Error("Demo unavailable");
    }

    const data = await response.json();

    const reply =
      data.reply ||
      data.response ||
      data.text ||
      data.message;

    if (typeof reply !== "string") {
      throw new Error("Unexpected response");
    }

    loading.textContent = reply;

    /* Save customer message and Esha's reply */

    chatHistory.push({
      role: "user",
      text: message
    });

    chatHistory.push({
      role: "model",
      text: reply
    });

    /* Keep the latest 20 messages */

    chatHistory = chatHistory.slice(-20);

  } catch (error) {
    loading.textContent =
      "The live AI demo is currently unavailable. " +
      "Please try again later or contact VOXORA AI.";

  } finally {
    chatBusy = false;
    chatMessages.scrollTop = chatMessages.scrollHeight;
    chatInput.focus();
  }
});

/* 4. CLIENT ENQUIRY */

const enquiryForm = document.getElementById("enquiryForm");
const formStatus = document.getElementById("formStatus");

const BUSINESS_EMAIL = "YOUR_BUSINESS_EMAIL";

enquiryForm.addEventListener("submit", event => {
  event.preventDefault();

  const name =
    document.getElementById("clientName").value.trim();

  const email =
    document.getElementById("clientEmail").value.trim();

  const service =
    document.getElementById("service").value;

  const message =
    document.getElementById("clientMessage").value.trim();

  if (BUSINESS_EMAIL === "YOUR_BUSINESS_EMAIL") {
    formStatus.textContent =
      "Enquiry is not enabled yet. " +
      "The agency business email must be configured.";

    return;
  }

  const subject =
    "VOXORA AI Project Enquiry - " + service;

  const body =
    "Name: " + name + "\n" +
    "Email: " + email + "\n" +
    "Service: " + service + "\n\n" +
    "Project Requirements:\n" + message;

  const mailto =
    "mailto:" + BUSINESS_EMAIL +
    "?subject=" + encodeURIComponent(subject) +
    "&body=" + encodeURIComponent(body);

  formStatus.textContent =
    "Opening your email application. " +
    "Please send the prepared email to complete your enquiry.";

  window.location.href = mailto;
});

/* 5. SCROLL REVEAL */

const revealItems = document.querySelectorAll(
  ".card, .project-card"
);

const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      revealObserver.unobserve(entry.target);
    }
  });
}, {
  threshold: 0.1
});

revealItems.forEach(item => revealObserver.observe(item));

/* 6. CLOSE MOBILE MENU WITH ESC */

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    navLinks.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.textContent = "☰";
  }
});
