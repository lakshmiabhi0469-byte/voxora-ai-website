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

/* 3. ESHA AI CONFIGURATION */

const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const chatMessages = document.getElementById("chatMessages");

const ESHA_API_URL =
  "https://voxora-ai-backend.lakshmiabhi0469.workers.dev/";

const micButton = document.getElementById("eshaMic");
const startButton = document.getElementById("eshaStart");
const endButton = document.getElementById("eshaEnd");
const voiceStatus = document.getElementById("eshaStatus");
const voicePanel = document.querySelector(".esha-voice-panel");

let chatBusy = false;
let chatHistory = [];
let voiceEnabled = true;
let voiceSession = false;
let listening = false;
let speaking = false;
let sessionId = 0;
let restartTimer = null;
let recognition = null;

/* 4. CHAT MESSAGES */

function addMessage(message, type) {
  const element = document.createElement("div");

  element.className = "message " + type;
  element.textContent = message;

  chatMessages.appendChild(element);
  chatMessages.scrollTop = chatMessages.scrollHeight;

  return element;
}

/* 5. VOICE STATUS */

function setVoiceStatus(message, active = false) {
  voiceStatus.textContent = message;

  voicePanel.classList.toggle("active", active);

  micButton.setAttribute(
    "aria-label",
    voiceSession
      ? "End voice conversation"
      : "Start voice conversation"
  );
}

/* 6. ESHA SPEAKING VOICE */

function speakReply(message) {
  return new Promise(resolve => {

    if (!voiceEnabled || !("speechSynthesis" in window)) {
      resolve();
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
      voices.find(v =>
        /female|zira|samantha/i.test(v.name)
      ) ||
      voices.find(v => v.lang.startsWith("en"));

    if (selectedVoice) {
      speech.voice = selectedVoice;
    }

    speaking = true;

    if (voiceSession) {
      setVoiceStatus("Esha is speaking...", true);
    }

    speech.onend = () => {
      speaking = false;
      resolve();
    };

    speech.onerror = () => {
      speaking = false;
      resolve();
    };

    window.speechSynthesis.speak(speech);

  });
}

if ("speechSynthesis" in window) {
  window.speechSynthesis.getVoices();
}

/* 7. SEND MESSAGE TO ESHA */

async function sendMessage(message) {
  message = message.trim();

  if (!message || chatBusy) return false;

  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  addMessage(message, "user");

  chatInput.value = "";
  chatBusy = true;

  if (voiceSession) {
    setVoiceStatus("Thinking...", true);
  }

  const loading = addMessage("Esha is thinking...", "bot");

  let success = false;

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

    chatHistory.push({
      role: "user",
      text: message
    });

    chatHistory.push({
      role: "model",
      text: reply
    });

    chatHistory = chatHistory.slice(-20);

    chatMessages.scrollTop = chatMessages.scrollHeight;

    await speakReply(reply);

    success = true;

  } catch (error) {

    loading.textContent =
      "The live AI demo is currently unavailable. " +
      "Please try again later.";

    if (voiceSession) {
      stopSession();
      setVoiceStatus("Connection error. Try again.");
    }

  } finally {

    chatBusy = false;

    chatMessages.scrollTop = chatMessages.scrollHeight;

  }

  return success;
}

/* 8. TEXT CHAT */

chatForm.addEventListener("submit", event => {
  event.preventDefault();

  if (chatBusy) return;

  const message = chatInput.value.trim();

  if (!message) return;

  if (voiceSession) {
    stopSession();
  }

  sendMessage(message);
});

/* 9. SPEECH RECOGNITION */

const SpeechRecognition =
  window.SpeechRecognition ||
  window.webkitSpeechRecognition;

function startListening() {

  if (
    !voiceSession ||
    listening ||
    speaking ||
    chatBusy ||
    !recognition
  ) return;

  try {

    recognition.start();

    listening = true;

    setVoiceStatus("Listening...", true);

  } catch (error) {

    stopSession();

    setVoiceStatus("Microphone unavailable. Try again.");

  }
}

function startSession() {

  if (voiceSession || chatBusy) return;

  if (!SpeechRecognition) {

    setVoiceStatus("Voice not supported in this browser.");

    return;
  }

  voiceSession = true;
  sessionId++;

  startButton.disabled = true;
  endButton.disabled = false;

  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  startListening();
}

function stopSession() {

  voiceSession = false;
  sessionId++;

  clearTimeout(restartTimer);

  startButton.disabled = false;
  endButton.disabled = true;

  if (recognition && listening) {
    try {
      recognition.abort();
    } catch (error) {}
  }

  listening = false;

  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  speaking = false;

  setVoiceStatus("Conversation ended");
}

/* 10. CONTINUOUS VOICE CONVERSATION */

if (SpeechRecognition) {

  recognition = new SpeechRecognition();

  recognition.lang = "en-IN";
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {

    listening = true;

    setVoiceStatus("Listening...", true);

  };

  recognition.onresult = async event => {

    if (!voiceSession || chatBusy) return;

    const transcript =
      event.results[0][0].transcript.trim();

    if (!transcript) return;

    const currentSession = sessionId;

    try {
      recognition.stop();
    } catch (error) {}

    listening = false;

    const success = await sendMessage(transcript);

    if (
      success &&
      voiceSession &&
      currentSession === sessionId
    ) {

      restartTimer = setTimeout(() => {
        startListening();
      }, 600);

    }

  };

  recognition.onend = () => {

    listening = false;

    if (voiceSession && !chatBusy && !speaking) {

      clearTimeout(restartTimer);

      restartTimer = setTimeout(() => {
        startListening();
      }, 600);

    }

  };

  recognition.onerror = event => {

    listening = false;

    if (!voiceSession) return;

    if (
      event.error === "not-allowed" ||
      event.error === "service-not-allowed"
    ) {

      stopSession();

      setVoiceStatus("Allow microphone permission.");

    } else if (event.error === "audio-capture") {

      stopSession();

      setVoiceStatus("Microphone not detected.");

    } else if (event.error === "network") {

      stopSession();

      setVoiceStatus("Voice network error. Try again.");

    }

  };

} else {

  startButton.disabled = true;
  micButton.disabled = true;

  setVoiceStatus("Use Chrome or Edge for voice.");

}

/* 11. GOLD VOICE CONTROLS */

startButton.addEventListener("click", startSession);

endButton.addEventListener("click", stopSession);

micButton.addEventListener("click", () => {

  if (voiceSession) {
    stopSession();
  } else {
    startSession();
  }

});

endButton.disabled = true;

/* 12. CLIENT ENQUIRY */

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

/* 13. SCROLL REVEAL */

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

/* 14. ESC KEY */

document.addEventListener("keydown", event => {

  if (event.key === "Escape") {

    navLinks.classList.remove("open");

    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.textContent = "☰";

    if (voiceSession) {
      stopSession();
    }

  }

});
