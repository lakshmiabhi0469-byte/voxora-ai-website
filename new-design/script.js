
/* =========================================
   VOXORA AI
   ORIGINAL PREMIUM WEBSITE + ESHA ASSISTANT
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  const $ = id => document.getElementById(id);

  const WORKER_URL =
    "https://voxora-ai-backend.lakshmiabhi0469.workers.dev/";

  const WHATSAPP = "917975511818";

  /* =====================================
     1. ORIGINAL NAVIGATION
  ===================================== */

  const menuToggle = $("menuToggle");
  const navMenu = $("navMenu");

  if (menuToggle && navMenu) {

    function closeMenu() {
      navMenu.classList.remove("active");
      menuToggle.classList.remove("active");
      menuToggle.setAttribute("aria-expanded", "false");
    }

    menuToggle.addEventListener("click", () => {

      const open = navMenu.classList.toggle("active");

      menuToggle.classList.toggle("active", open);

      menuToggle.setAttribute(
        "aria-expanded", String(open)
      );

    });

    navMenu.querySelectorAll("a").forEach(link => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("click", event => {

      if (
        !navMenu.contains(event.target) &&
        !menuToggle.contains(event.target)
      ) {
        closeMenu();
      }

    });

    document.addEventListener("keydown", event => {
      if (event.key === "Escape") closeMenu();
    });

  }

  /* =====================================
     2. ORIGINAL SCROLL ANIMATIONS
  ===================================== */

  const revealElements =
    document.querySelectorAll(".reveal");

  if ("IntersectionObserver" in window) {

    const observer = new IntersectionObserver(
      entries => {

        entries.forEach(entry => {

          if (entry.isIntersecting) {

            entry.target.classList.add("visible");
            observer.unobserve(entry.target);

          }

        });

      },
      { threshold: 0.1 }
    );

    revealElements.forEach(el => observer.observe(el));

  } else {

    revealElements.forEach(el => {
      el.classList.add("visible");
    });

  }

  /* =====================================
     3. ACTIVE NAVIGATION
  ===================================== */

  const sections =
    document.querySelectorAll("main section[id]");

  const navLinks =
    document.querySelectorAll(".nav-link");

  function updateNavigation() {

    let current = "home";

    sections.forEach(section => {

      if (
        section.getBoundingClientRect().top < 180
      ) {
        current = section.id;
      }

    });

    navLinks.forEach(link => {

      link.classList.toggle(
        "active",
        link.getAttribute("href") === "#" + current
      );

    });

    const topButton = $("backToTop");

    if (topButton) {
      topButton.classList.toggle(
        "visible", window.scrollY > 450
      );
    }

  }

  window.addEventListener(
    "scroll", updateNavigation, { passive: true }
  );

  updateNavigation();

  if ($("backToTop")) {

    $("backToTop").addEventListener("click", () => {

      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });

    });

  }

  if ($("year")) {
    $("year").textContent = new Date().getFullYear();
  }

  /* =====================================
     4. WHATSAPP CONTACT
  ===================================== */

  const whatsappLink = $("whatsappLink");

  if (whatsappLink) {

    const message =
      "Hello VOXORA AI! I am interested in your " +
      "AI automation services. I would like to " +
      "discuss my business requirements.";

    whatsappLink.href =
      "https://wa.me/" + WHATSAPP +
      "?text=" + encodeURIComponent(message);

  }

  /* =====================================
     5. ESHA DEMO BUTTON
  ===================================== */

  const projectInfo =
    document.querySelector(".project-info");

  if (!projectInfo) return;

  const demoButton = document.createElement("a");

  demoButton.href = "#esha-demo";
  demoButton.className = "btn btn-primary";
  demoButton.textContent = "Talk to Esha ↗";

  projectInfo.appendChild(demoButton);

  /* =====================================
     6. ESHA CONVERSATION PANEL
  ===================================== */

  const demo = document.createElement("section");

  demo.id = "esha-demo";
  demo.className = "section esha-demo";

  demo.innerHTML = `

    <div class="section-heading">

      <span class="eyebrow">
        INTERACTIVE AI EXPERIENCE
      </span>

      <h2>
        Talk with
        <span class="gradient-text">Esha.</span>
      </h2>

      <p>
        Experience a voice and chat assistant
        for interior design enquiries.
      </p>

    </div>

    <div class="esha-layout">

      <aside class="esha-voice-panel">

        <div class="esha-mic-ring">

          <button id="eshaMic"
            class="esha-mic-button"
            aria-label="Start voice conversation">

            <svg width="38" height="38"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6">

              <rect x="9" y="2" width="6"
                height="13" rx="3"/>

              <path d="M5 10v2a7 7 0 0 0 14 0v-2
                M12 19v3 M8 22h8"/>

            </svg>

          </button>

        </div>

        <h3>Esha AI Assistant</h3>

        <p id="eshaStatus" role="status">
          Ready to listen
        </p>

        <div class="esha-wave">
          <i></i><i></i><i></i><i></i><i></i>
          <i></i><i></i><i></i><i></i>
        </div>

        <div class="esha-controls">

          <button id="eshaStart"
            class="btn btn-primary">
            Start Voice
          </button>

          <button id="eshaEnd"
            class="btn btn-outline">
            Stop
          </button>

        </div>

        <p class="esha-disclosure">
          Fictional portfolio demonstration.
          No real quotations or appointments.
        </p>

      </aside>

      <div class="esha-chat-panel">

        <div class="esha-chat-header">

          <div>
            <strong>Esha Assistant</strong>
            <p>AI enquiry conversation</p>
          </div>

          <button id="resetChat"
            class="btn btn-outline">
            New Chat
          </button>

        </div>

        <div id="chatMessages"
          class="esha-messages"
          role="log"
          aria-live="polite">
        </div>

        <form id="chatForm"
          class="esha-chat-form">

          <input id="chatInput"
            placeholder="Type your message..."
            maxlength="2000"
            autocomplete="off"
            required>

          <button class="btn btn-primary"
            type="submit">
            Send
          </button>

        </form>

      </div>

    </div>

  `;

  const workSection = $("work");

  workSection.insertAdjacentElement(
    "afterend", demo
  );

  /* =====================================
     7. CHAT AND VOICE ELEMENTS
  ===================================== */

  const messages = $("chatMessages");
  const form = $("chatForm");
  const input = $("chatInput");

  const mic = $("eshaMic");
  const start = $("eshaStart");
  const stop = $("eshaEnd");
  const status = $("eshaStatus");
  const panel = demo.querySelector(".esha-voice-panel");

  const Recognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  const speech = window.speechSynthesis;

  let history = [];
  let busy = false;
  let voiceMode = false;
  let listening = false;
  let speaking = false;

  let recognition = null;
  let controller = null;
  let timer = null;

  let session = 0;
  let voiceTurn = 0;

  function setStatus(text) {
    status.textContent = text;
  }

  function addMessage(role, text) {

    const bubble = document.createElement("div");

    bubble.className =
      "esha-message " +
      (role === "user" ? "user" : "ai");

    bubble.textContent = text;

    messages.appendChild(bubble);

    messages.scrollTop = messages.scrollHeight;

  }

  function welcome() {

    addMessage(
      "assistant",
      "Hi! I'm Esha, a fictional AI interior " +
      "design enquiry assistant. I can help you " +
      "explore design ideas and collect your " +
      "project requirements. How can I help?"
    );

  }

  function setBusy(value) {

    busy = value;

    input.disabled = value;

    form.querySelector("button").disabled = value;

    start.disabled = value;

  }

  function remember(role, content) {

    history.push({ role, content });

    history = history.slice(-40);

  }

  welcome();

  /* =====================================
     8. AI BACKEND CONNECTION
  ===================================== */

  async function sendMessage(text) {

    const message = text.trim();

    if (!message || busy) return;

    const currentSession = session;

    addMessage("user", message);

    setBusy(true);

    setStatus("Esha is thinking...");

    controller = new AbortController();

    try {

      const response = await fetch(WORKER_URL, {

        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        signal: controller.signal,

        body: JSON.stringify({
          message: message,
          history: history.slice(-40)
        })

      });

      if (!response.ok) {
        throw new Error("Connection failed");
      }

      const data = await response.json();

      if (currentSession !== session) return;

      const reply =
        typeof data.reply === "string"
          ? data.reply.trim()
          : "";

      if (!reply) {
        throw new Error("Empty response");
      }

      remember("user", message);
      remember("assistant", reply);

      addMessage("assistant", reply);

      if (voiceMode) {

        speakReply(reply);

      } else {

        setStatus("Ready");

      }

    } catch (error) {

      if (
        currentSession !== session ||
        error.name === "AbortError"
      ) return;

      console.error(error);

      addMessage(
        "assistant",
        "Sorry, I couldn't connect. Please try again."
      );

      stopVoice();

      setStatus("Connection unavailable");

    } finally {

      if (currentSession === session) {

        setBusy(false);
        controller = null;

      }

    }

  }

  /* =====================================
     9. TEXT CHAT
  ===================================== */

  form.addEventListener("submit", event => {

    event.preventDefault();

    const message = input.value.trim();

    if (!message || busy) return;

    input.value = "";

    stopVoice();

    sendMessage(message);

  });

  /* =====================================
     10. SPOKEN AI RESPONSE
  ===================================== */

  function speakReply(text) {

    if (!speech || !voiceMode) {

      setStatus("Text response available");
      return;

    }

    const turn = ++voiceTurn;

    speech.cancel();

    const utterance =
      new SpeechSynthesisUtterance(text);

    utterance.lang = "en-IN";
    utterance.rate = 0.95;
    utterance.pitch = 1;

    const voices = speech.getVoices();

    const voice =
      voices.find(v => v.lang === "en-IN") ||
      voices.find(v => v.lang === "en-GB") ||
      voices.find(v => v.lang === "en-US");

    if (voice) utterance.voice = voice;

    speaking = true;

    panel.classList.add("speaking");

    setStatus("Esha is speaking...");

    utterance.onend = () => {

      if (turn !== voiceTurn) return;

      speaking = false;

      panel.classList.remove("speaking");

      if (voiceMode) {

        timer = setTimeout(() => {

          if (voiceMode) startListening();

        }, 700);

      }

    };

    utterance.onerror = () => {

      if (turn !== voiceTurn) return;

      stopVoice();

      setStatus("Voice output unavailable");

    };

    speech.speak(utterance);

  }

  /* =====================================
     11. MICROPHONE RECOGNITION
  ===================================== */

  if (Recognition) {

    recognition = new Recognition();

    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {

      if (!voiceMode) {
        recognition.abort();
        return;
      }

      listening = true;

      panel.classList.add("listening");

      setStatus("Listening...");

    };

    recognition.onresult = event => {

      if (!voiceMode || busy || speaking) return;

      const result =
        event.results[event.results.length - 1];

      if (!result.isFinal) return;

      const message = result[0].transcript.trim();

      listening = false;

      panel.classList.remove("listening");

      try {
        recognition.stop();
      } catch (error) {}

      if (message) sendMessage(message);

    };

    recognition.onerror = event => {

      if (event.error === "aborted") return;

      stopVoice();

      if (event.error === "not-allowed") {

        setStatus("Please allow microphone access");

      } else if (event.error === "no-speech") {

        setStatus("No speech detected. Press Start.");

      } else {

        setStatus("Microphone unavailable");

      }

    };

    recognition.onend = () => {

      listening = false;

      panel.classList.remove("listening");

      if (voiceMode && !busy && !speaking) {

        setStatus("Ready to listen");

      }

    };

  }

  /* =====================================
     12. VOICE CONTROLS
  ===================================== */

  function startListening() {

    if (!recognition) {

      setStatus("Use Chrome or Edge for voice");
      return;

    }

    if (
      !voiceMode ||
      listening ||
      speaking ||
      busy
    ) return;

    try {

      listening = true;

      setStatus("Starting microphone...");

      recognition.start();

    } catch (error) {

      listening = false;
      voiceMode = false;

      setStatus("Press Start to try again");

    }

  }

  function startVoice() {

    if (busy || voiceMode) return;

    if (!recognition || !speech) {

      setStatus("Voice is not supported here");
      return;

    }

    voiceMode = true;

    startListening();

  }

  function stopVoice() {

    voiceMode = false;
    listening = false;
    speaking = false;

    voiceTurn++;

    clearTimeout(timer);

    if (recognition) {

      try {
        recognition.abort();
      } catch (error) {}

    }

    if (speech) speech.cancel();

    panel.classList.remove(
      "listening", "speaking"
    );

    setStatus("Voice stopped");

  }

  start.addEventListener("click", startVoice);

  stop.addEventListener("click", stopVoice);

  mic.addEventListener("click", () => {

    if (voiceMode) {
      stopVoice();
    } else {
      startVoice();
    }

  });

  /* =====================================
     13. NEW CONVERSATION
  ===================================== */

  $("resetChat").addEventListener("click", () => {

    session++;

    if (controller) controller.abort();

    controller = null;

    stopVoice();

    history = [];

    messages.replaceChildren();

    input.value = "";

    setBusy(false);

    setStatus("Ready to listen");

    welcome();

  });

});
