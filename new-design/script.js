
/* =========================================
   VOXORA AI - ESHA ASSISTANT
   CHAT + VOICE INPUT + ENQUIRY MEMORY
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  const $ = id => document.getElementById(id);

  const menuBtn = $("menuBtn");
  const navLinks = $("navLinks");

  const chatForm = $("chatForm");
  const chatInput = $("chatInput");
  const chatMessages = $("chatMessages");

  const micButton = $("eshaMic");
  const startButton = $("eshaStart");
  const endButton = $("eshaEnd");
  const voiceStatus = $("eshaStatus");

  const voicePanel =
    document.querySelector(".esha-voice-panel");

  const enquiryForm = $("enquiryForm");
  const formStatus = $("formStatus");

  const ESHA_API_URL =
    "https://voxora-ai-backend.lakshmiabhi0469.workers.dev/";

  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  let chatHistory = [];
  let chatBusy = false;
  let voiceSession = false;
  let listening = false;
  let recognition = null;
  let restartTimer = null;
  let sessionId = 0;

  /* MOBILE NAVIGATION */

  if (menuBtn && navLinks) {

    menuBtn.addEventListener("click", () => {

      const open = navLinks.classList.toggle("open");

      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.textContent = open ? "✕" : "☰";

    });

    navLinks.querySelectorAll("a").forEach(link => {

      link.addEventListener("click", () => {

        navLinks.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
        menuBtn.textContent = "☰";

      });

    });

  }

  /* CHAT DISPLAY */

  function addMessage(message, type) {

    if (!chatMessages) return null;

    const element = document.createElement("div");

    element.className = "message " + type;
    element.textContent = message;

    chatMessages.appendChild(element);

    chatMessages.scrollTop = chatMessages.scrollHeight;

    return element;

  }

  /* VOICE STATUS */

  function setVoiceStatus(message, active = false) {

    if (voiceStatus) {
      voiceStatus.textContent = message;
    }

    if (voicePanel) {
      voicePanel.classList.toggle("active", active);
    }

    if (micButton) {

      micButton.setAttribute(
        "aria-label",
        voiceSession
          ? "End voice conversation"
          : "Start voice conversation"
      );

    }

  }

  /* SEND MESSAGE TO ESHA */

  async function sendMessage(message) {

    message = message.trim();

    if (!message || chatBusy) return false;

    chatBusy = true;

    addMessage(message, "user");

    if (chatInput) chatInput.value = "";

    if (voiceSession) {
      setVoiceStatus("Esha is thinking...", true);
    }

    const loading = addMessage("Esha is thinking...", "bot");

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
        throw new Error("Backend error: " + response.status);
      }

      const data = await response.json();

      const reply =
        data.reply ||
        data.response ||
        data.text ||
        data.message;

      if (typeof reply !== "string" || !reply.trim()) {
        throw new Error("Invalid AI response");
      }

      if (loading) loading.textContent = reply;

      /* Save conversation history */

      chatHistory.push({
        role: "user",
        text: message
      });

      chatHistory.push({
        role: "model",
        text: reply
      });

      chatHistory = chatHistory.slice(-20);

      if (chatMessages) {
        chatMessages.scrollTop = chatMessages.scrollHeight;
      }

      return true;

    } catch (error) {

      console.error("Esha API error:", error);

      if (loading) {
        loading.textContent =
          "Unable to connect to Esha. Please try again.";
      }

      if (voiceSession) {
        stopSession();
        setVoiceStatus("Connection error. Please retry.");
      }

      return false;

    } finally {

      chatBusy = false;

    }

  }

  /* TEXT CHAT */

  if (chatForm && chatInput) {

    chatForm.addEventListener("submit", event => {

      event.preventDefault();

      if (chatBusy) return;

      const message = chatInput.value.trim();

      if (!message) return;

      if (voiceSession) stopSession();

      sendMessage(message);

    });

  }

  /* START MICROPHONE */

  function startListening() {

    if (
      !voiceSession ||
      listening ||
      chatBusy ||
      !recognition
    ) return;

    try {

      listening = true;

      setVoiceStatus("Starting microphone...", true);

      recognition.start();

    } catch (error) {

      console.error(error);

      listening = false;

      stopSession();

      setVoiceStatus("Microphone unavailable. Try again.");

    }

  }

  /* START CONVERSATION */

  function startSession() {

    if (voiceSession || chatBusy) return;

    if (!SpeechRecognition || !recognition) {

      setVoiceStatus("Use Chrome or Edge for voice.");

      return;

    }

    voiceSession = true;
    sessionId++;

    if (startButton) startButton.disabled = true;
    if (endButton) endButton.disabled = false;

    setVoiceStatus("Requesting microphone...", true);

    startListening();

  }

  /* END CONVERSATION */

  function stopSession() {

    voiceSession = false;
    sessionId++;

    clearTimeout(restartTimer);

    if (startButton) startButton.disabled = false;
    if (endButton) endButton.disabled = true;

    if (recognition) {

      try {
        recognition.abort();
      } catch (error) {}

    }

    listening = false;

    setVoiceStatus("Conversation ended");

  }

  /* SPEECH RECOGNITION */

  if (SpeechRecognition) {

    try {

      recognition = new SpeechRecognition();

      recognition.lang = "en-IN";
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {

        if (!voiceSession) return;

        listening = true;

        setVoiceStatus("Listening... Speak now", true);

      };

      recognition.onresult = async event => {

        if (!voiceSession || chatBusy) return;

        const transcript =
          event.results[event.results.length - 1][0]
            .transcript.trim();

        if (!transcript) return;

        const currentSession = sessionId;

        listening = false;

        try {
          recognition.stop();
        } catch (error) {}

        const success = await sendMessage(transcript);

        if (
          success &&
          voiceSession &&
          currentSession === sessionId
        ) {

          setVoiceStatus("Reply shown in chat", true);

          clearTimeout(restartTimer);

          restartTimer = setTimeout(() => {
            startListening();
          }, 1000);

        }

      };

      recognition.onend = () => {

        listening = false;

        if (voiceSession && !chatBusy) {

          clearTimeout(restartTimer);

          restartTimer = setTimeout(() => {
            startListening();
          }, 1000);

        }

      };

      recognition.onerror = event => {

        listening = false;

        if (!voiceSession) return;

        console.error("Voice error:", event.error);

        if (
          event.error === "not-allowed" ||
          event.error === "service-not-allowed"
        ) {

          stopSession();

          setVoiceStatus("Microphone permission denied.");

        } else if (
          event.error === "audio-capture" ||
          event.error === "network"
        ) {

          stopSession();

          setVoiceStatus("Microphone or network error.");

        }

      };

    } catch (error) {

      console.error("Voice initialization error:", error);

      setVoiceStatus("Voice initialization failed.");

    }

  } else {

    setVoiceStatus("Use Chrome or Edge for voice.");

  }

  /* VOICE BUTTONS */

  if (startButton) {

    startButton.disabled = false;
    startButton.addEventListener("click", startSession);

  }

  if (endButton) {

    endButton.disabled = true;
    endButton.addEventListener("click", stopSession);

  }

  if (micButton) {

    micButton.disabled = false;

    micButton.addEventListener("click", () => {

      if (voiceSession) {
        stopSession();
      } else {
        startSession();
      }

    });

  }

  /* CLIENT ENQUIRY FORM */

  if (enquiryForm) {

    enquiryForm.addEventListener("submit", event => {

      event.preventDefault();

      const BUSINESS_EMAIL = "YOUR_BUSINESS_EMAIL";

      if (BUSINESS_EMAIL === "YOUR_BUSINESS_EMAIL") {

        if (formStatus) {
          formStatus.textContent =
            "Business email is not configured yet.";
        }

        return;

      }

      const name = $("clientName").value.trim();
      const email = $("clientEmail").value.trim();
      const service = $("service").value;
      const message = $("clientMessage").value.trim();

      const subject =
        "VOXORA AI Project Enquiry - " + service;

      const body =
        "Name: " + name + "\n" +
        "Email: " + email + "\n" +
        "Service: " + service + "\n\n" +
        "Project Requirements:\n" + message;

      window.location.href =
        "mailto:" + BUSINESS_EMAIL +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);

    });

  }

  /* ACTIVE NAVIGATION */

  if ("IntersectionObserver" in window) {

    const sections =
      document.querySelectorAll("main section[id]");

    const navItems =
      document.querySelectorAll(".nav-links a:not(.nav-cta)");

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

  }

  /* SCROLL REVEAL */

  const revealItems =
    document.querySelectorAll(".card, .project-card");

  if ("IntersectionObserver" in window) {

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

  } else {

    revealItems.forEach(item => item.classList.add("visible"));

  }

  /* ESCAPE KEY */

  document.addEventListener("keydown", event => {

    if (event.key === "Escape") {

      if (navLinks) navLinks.classList.remove("open");

      if (menuBtn) {

        menuBtn.setAttribute("aria-expanded", "false");
        menuBtn.textContent = "☰";

      }

      if (voiceSession) stopSession();

    }

  });

  console.log("VOXORA AI: Esha initialized.");

});
