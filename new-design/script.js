/* =========================================
   VOXORA AI - PORTFOLIO JAVASCRIPT
   ESHA VOICE AI + CHAT MEMORY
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

/* 3. ESHA AI CHAT */

const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatMessages = document.getElementById("chatMessages");

const ESHA_API_URL =
  "https://voxora-ai-backend.lakshmiabhi0469.workers.dev/";

let chatBusy = false;
let chatHistory = [];
let voiceEnabled = true;
let listening = false;

/* 4. VOICE BUTTONS */

const micButton = document.createElement("button");

micButton.type = "button";
micButton.textContent = "🎤";
micButton.title = "Speak to Esha";
micButton.setAttribute("aria-label", "Speak to Esha");

micButton.style.cssText = `
  background: #a477ff;
  color: white;
  border: none;
  border-radius: 12px;
  padding: 12px 16px;
  cursor: pointer;
  font-size: 20px;
  margin: 5px;
`;

chatForm.appendChild(micButton);

const voiceButton = document.createElement("button");

voiceButton.type = "button";
voiceButton.textContent = "🔊";
voiceButton.title = "Mute voice";
voiceButton.setAttribute("aria-label", "Mute voice");

voiceButton.style.cssText = `
  background: #20243b;
  color: white;
  border: 1px solid #a477ff;
  border-radius: 12px;
  padding: 12px 16px;
  cursor: pointer;
  font-size: 20px;
  margin: 5px;
`;

chatForm.appendChild(voiceButton);

/* 5. CHAT MESSAGES */

function addMessage(message, type) {
  const element = document.createElement("div");

  element.className = "message " + type;
  element.textContent = message;

  chatMessages.appendChild(element);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

/* 6. ESHA SPEAKING VOICE */

function speakReply(message) {
  if (!voiceEnabled || !("speechSynthesis" in window)) {
    return;
  }

  window.speechSynthesis.cancel();

  const cleanText = message
    .replace(/[*#_]/g, "")
    .replace(/₹/g, "rupees ");

  const speech = new SpeechSynthesisUtterance(cleanText);

  speech.lang = "en-IN";
  speech.rate = 0.95;
  speech.pitch = 1.1;
  speech.volume = 1;

  const voices = window.speechSynthesis.getVoices();

  const selectedVoice =
    voices.find(v =>
      v.lang === "en-IN" &&
      /female|heera|neerja|raveena|veena/i.test(v.name)
    ) ||
    voices.find(v => v.lang === "en-IN") ||
    voices.find(v => /female|zira|samantha/i.test(v.name)) ||
    voices.find(v => v.lang.startsWith("en"));

  if (selectedVoice) {
    speech.voice = selectedVoice;
  }

  window.speechSynthesis.speak(speech);
}

/* Load available browser voices */

if ("speechSynthesis" in window) {
  window.speechSynthesis.getVoices();
}

/* 7. VOICE MUTE / UNMUTE */

voiceButton.addEventListener("click", () => {
  voiceEnabled = !voiceEnabled;

  voiceButton.textContent = voiceEnabled ? "🔊" : "🔇";

  voiceButton.title = voiceEnabled
    ? "Mute voice"
    : "Enable voice";

  voiceButton.setAttribute("aria-label", voiceButton.title);

  if (!voiceEnabled && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
});

/* 8. SEND MESSAGE TO ESHA */

async function sendMessage(message) {
  message = message.trim();

  if (!message || chatBusy) return;

  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  addMessage(message, "user");

  chatInput.value = "";
  chatBusy = true;
  micButton.disabled = true;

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

    /* Save conversation memory */

    chatHistory.push({
      role: "user",
      text: message
    });

    chatHistory.push({
      role: "model",
      text: reply
    });

    chatHistory = chatHistory.slice(-20);

    /* Speak Esha's response */

    speakReply(reply);

  } catch (error) {
    loading.textContent =
      "The live AI demo is currently unavailable. " +
      "Please try again later or contact VOXORA AI.";

  } finally {
    chatBusy = false;
    micButton.disabled = false;
    chatMessages.scrollTop = chatMessages.scrollHeight;
    chatInput.focus();
  }
}

/* 9. TEXT CHAT SUBMISSION */

chatForm.addEventListener("submit", event => {
  event.preventDefault();
  sendMessage(chatInput.value);
});

/* 10. MICROPHONE SPEECH RECOGNITION */

const SpeechRecognition =
  window.SpeechRecognition ||
  window.webkitSpeechRecognition;

if (SpeechRecognition) {
  const recognition = new SpeechRecognition();

  recognition.lang = "en-IN";
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  micButton.addEventListener("click", () => {
    if (chatBusy) return;

    if (listening) {
      recognition.stop();
      return;
    }

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    try {
      recognition.start();
    } catch (error) {
      console.log("Microphone could not start.");
    }
  });

  recognition.onstart = () => {
    listening = true;
    micButton.textContent = "🔴";
    micButton.title = "Stop listening";
    chatInput.placeholder = "Listening...";
  };

  recognition.onresult = event => {
    const transcript =
      event.results[0][0].transcript;

    chatInput.value = transcript;

    sendMessage(transcript);
  };

  recognition.onerror = event => {
    listening = false;
    micButton.textContent = "🎤";

    if (event.error === "not-allowed") {
      addMessage(
        "Please allow microphone permission in your browser.",
        "bot"
      );
    } else if (event.error === "no-speech") {
      addMessage(
        "I couldn't hear you. Please try again.",
        "bot"
      );
    } else {
      addMessage(
        "Voice input is unavailable. Please try again or type your message.",
        "bot"
      );
    }
  };

  recognition.onend = () => {
    listening = false;
    micButton.textContent = "🎤";
    micButton.title = "Speak to Esha";
    chatInput.placeholder = "Type your message...";
  };

} else {
  micButton.disabled = true;
  micButton.title = "Voice input not supported in this browser";
}

/* 11. CLIENT ENQUIRY */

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

/* 12. SCROLL REVEAL */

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

/* 13. CLOSE MOBILE MENU WITH ESC */

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    navLinks.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.textContent = "☰";

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }
});
