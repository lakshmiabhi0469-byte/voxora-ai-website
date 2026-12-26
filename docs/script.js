/* =========================================
   VOXORA AI - ESHA ASSISTANT
   CHAT + VOICE INPUT + VOICE OUTPUT + ENQUIRY MEMORY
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

  /* VOICE OUTPUT (free browser speech) */
  function speakReply(text, onDone) {
    if (!("speechSynthesis" in window)) { if (onDone) onDone(); return; }
    window.speechSynthesis.cancel();
    const clean = text.replace(/[*_#`>]/g, "").slice(0, 600);
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = "en-IN"; utter.rate = 0.98; utter.pitch = 1.05;
    const voices = window.speechSynthesis.getVoices();
    const pick = voices.find(v => /en[-_]IN/i.test(v.lang) && /female|zira|veena|priya/i.test(v.name))
      || voices.find(v => /en[-_]IN/i.test(v.lang))
      || voices.find(v => /^en/i.test(v.lang));
    if (pick) utter.voice = pick;
    setVoiceStatus("Esha is speaking...", true);
    utter.onend = utter.onerror = () => { if (onDone) onDone(); };
    window.speechSynthesis.speak(utter);
  }
  function stopSpeaking() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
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

      return reply;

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
    stopSpeaking();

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

        const reply = await sendMessage(transcript);

        if (
          reply &&
          voiceSession &&
          currentSession === sessionId
        ) {
          speakReply(reply, () => {
            if (voiceSession && currentSession === sessionId) {
              clearTimeout(restartTimer);
              restartTimer = setTimeout(startListening, 600);
            }
          });
        }

      };

      recognition.onend = () => {

        listening = false;

        if (voiceSession && !chatBusy && !window.speechSynthesis?.speaking) {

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

  /* CLIENT ENQUIRY FORM — WhatsApp + Email */
  const WHATSAPP_NUMBER = "917975511818";
  const BUSINESS_EMAIL = "lakshmiabhi0469@gmail.com";

  function enquiryText() {
    const name = $("clientName").value.trim();
    const email = $("clientEmail").value.trim();
    const service = $("service").value;
    const message = $("clientMessage").value.trim();
    return { name, email, service, message,
      text: "Hello VOXORA AI, I have a project enquiry.\n\nName: " + name +
        "\nEmail: " + email + "\nService: " + service +
        "\n\nProject Requirements:\n" + message };
  }

  if (enquiryForm) {
    enquiryForm.addEventListener("submit", event => {
      event.preventDefault();
      const q = enquiryText();
      window.open("https://wa.me/" + WHATSAPP_NUMBER + "?text=" +
        encodeURIComponent(q.text), "_blank", "noopener");
      if (formStatus) formStatus.textContent =
        "Opening WhatsApp with your enquiry ready to send.";
    });
    const emailBtn = $("enquiryEmailBtn");
    if (emailBtn) emailBtn.addEventListener("click", () => {
      if (!enquiryForm.reportValidity()) return;
      const q = enquiryText();
      window.location.href = "mailto:" + BUSINESS_EMAIL +
        "?subject=" + encodeURIComponent("VOXORA AI Project Enquiry - " + q.service) +
        "&body=" + encodeURIComponent(q.text);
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
