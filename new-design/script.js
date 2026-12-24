/* =========================================
   VOXORA AI
   ESHA VOICE + CHAT ASSISTANT
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  /* =====================================
     1. ELEMENTS
  ===================================== */

  const menuBtn = document.getElementById("menuBtn");
  const navLinks = document.getElementById("navLinks");

  const chatForm = document.getElementById("chatForm");
  const chatInput = document.getElementById("chatInput");
  const chatMessages = document.getElementById("chatMessages");

  const micButton = document.getElementById("eshaMic");
  const startButton = document.getElementById("eshaStart");
  const endButton = document.getElementById("eshaEnd");
  const voiceStatus = document.getElementById("eshaStatus");

  const voicePanel =
    document.querySelector(".esha-voice-panel");

  const enquiryForm =
    document.getElementById("enquiryForm");

  const formStatus =
    document.getElementById("formStatus");

  /* =====================================
     2. BACKEND CONFIGURATION
  ===================================== */

  const ESHA_API_URL =
    "https://voxora-ai-backend.lakshmiabhi0469.workers.dev/";

  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  let chatHistory = [];
  let chatBusy = false;
  let voiceSession = false;
  let listening = false;
  let speaking = false;
  let recognition = null;
  let restartTimer = null;
  let sessionId = 0;

  /* =====================================
     3. MOBILE NAVIGATION
  ===================================== */

  if (menuBtn && navLinks) {

    menuBtn.addEventListener("click", () => {

      const isOpen =
        navLinks.classList.toggle("open");

      menuBtn.setAttribute(
        "aria-expanded",
        String(isOpen)
      );

      menuBtn.textContent =
        isOpen ? "✕" : "☰";

    });

    navLinks.querySelectorAll("a").forEach(link => {

      link.addEventListener("click", () => {

        navLinks.classList.remove("open");

        menuBtn.setAttribute(
          "aria-expanded",
          "false"
        );

        menuBtn.textContent = "☰";

      });

    });

  }

  /* =====================================
     4. CHAT MESSAGE DISPLAY
  ===================================== */

  function addMessage(message, type) {

    const element =
      document.createElement("div");

    element.className = "message " + type;

    element.textContent = message;

    chatMessages.appendChild(element);

    chatMessages.scrollTop =
      chatMessages.scrollHeight;

    return element;

  }

  /* =====================================
     5. VOICE STATUS
  ===================================== */

  function setVoiceStatus(message, active = false) {

    voiceStatus.textContent = message;

    if (voicePanel) {
      voicePanel.classList.toggle(
        "active",
        active
      );
    }

    micButton.setAttribute(
      "aria-label",
      voiceSession
        ? "End voice conversation"
        : "Start voice conversation"
    );

  }

  /* =====================================
     6. ESHA SPEAKING
  ===================================== */

  function speakReply(message) {

    return new Promise(resolve => {

      if (!("speechSynthesis" in window)) {
        resolve();
        return;
      }

      window.speechSynthesis.cancel();

      const cleanText = message
        .replace(/[*#_]/g, "")
        .replace(/₹/g, " rupees ");

      const speech =
        new SpeechSynthesisUtterance(cleanText);

      speech.lang = "en-IN";
      speech.rate = 0.95;
      speech.pitch = 1.05;
      speech.volume = 1;

      const voices =
        window.speechSynthesis.getVoices();

      const selectedVoice =
        voices.find(v =>
          v.lang === "en-IN" &&
          /female|heera|neerja|raveena|veena/i.test(v.name)
        ) ||
        voices.find(v => v.lang === "en-IN") ||
        voices.find(v =>
          /female|zira|samantha/i.test(v.name)
        ) ||
        voices.find(v =>
          v.lang.startsWith("en")
        );

      if (selectedVoice) {
        speech.voice = selectedVoice;
      }

      speaking = true;

      if (voiceSession) {
        setVoiceStatus(
          "Esha is speaking...",
          true
        );
      }

      let finished = false;

      function finishSpeech() {

        if (finished) return;

        finished = true;

        speaking = false;

        clearTimeout(speechTimeout);

        resolve();

      }

      const speechTimeout = setTimeout(() => {

        window.speechSynthesis.cancel();

        finishSpeech();

      }, 45000);

      speech.onend = finishSpeech;
      speech.onerror = finishSpeech;

      window.speechSynthesis.speak(speech);

    });

  }

  if ("speechSynthesis" in window) {
    window.speechSynthesis.getVoices();
  }

  /* =====================================
     7. SEND MESSAGE TO BACKEND
  ===================================== */

  async function sendMessage(message, useVoice = false) {

    message = message.trim();

    if (!message || chatBusy) {
      return false;
    }

    chatBusy = true;

    addMessage(message, "user");

    chatInput.value = "";

    if (voiceSession) {
      setVoiceStatus("Thinking...", true);
    }

    const loading =
      addMessage("Esha is thinking...", "bot");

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
        throw new Error(
          "Backend error: " + response.status
        );
      }

      const data = await response.json();

      const reply =
        data.reply ||
        data.response ||
        data.text ||
        data.message;

      if (typeof reply !== "string") {
        throw new Error("Invalid AI response");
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

      chatMessages.scrollTop =
        chatMessages.scrollHeight;

      if (useVoice && voiceSession) {
        await speakReply(reply);
      }

      return true;

    } catch (error) {

      console.error("Esha API error:", error);

      loading.textContent =
        "Unable to connect to Esha. Please try again.";

      if (voiceSession) {

        stopSession();

        setVoiceStatus(
          "Connection error. Please retry."
        );

      }

      return false;

    } finally {

      chatBusy = false;

    }

  }

  /* =====================================
     8. TEXT CHAT
  ===================================== */

  if (chatForm) {

    chatForm.addEventListener("submit", event => {

      event.preventDefault();

      if (chatBusy) return;

      const message =
        chatInput.value.trim();

      if (!message) return;

      if (voiceSession) {
        stopSession();
      }

      sendMessage(message);

    });

  }

  /* =====================================
     9. START LISTENING
  ===================================== */

  function startListening() {

    if (
      !voiceSession ||
      listening ||
      speaking ||
      chatBusy ||
      !recognition
    ) {
      return;
    }

    try {

      listening = true;

      setVoiceStatus(
        "Starting microphone...",
        true
      );

      recognition.start();

    } catch (error) {

      console.error(error);

      listening = false;

      stopSession();

      setVoiceStatus(
        "Microphone unavailable. Try again."
      );

    }

  }

  /* =====================================
     10. START CONVERSATION
  ===================================== */

  function startSession() {

    if (voiceSession || chatBusy) return;

    if (!SpeechRecognition) {

      setVoiceStatus(
        "Voice unavailable. Try Chrome or Edge."
      );

      alert(
        "Please open this website in Google Chrome " +
        "or Microsoft Edge for voice conversation."
      );

      return;

    }

    voiceSession = true;

    sessionId++;

    startButton.disabled = true;
    endButton.disabled = false;

    setVoiceStatus(
      "Requesting microphone...",
      true
    );

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    startListening();

  }

  /* =====================================
     11. END CONVERSATION
  ===================================== */

  function stopSession() {

    voiceSession = false;

    sessionId++;

    clearTimeout(restartTimer);

    startButton.disabled = false;
    endButton.disabled = true;

    if (recognition) {

      try {
        recognition.abort();
      } catch (error) {}

    }

    listening = false;
    speaking = false;

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    setVoiceStatus("Conversation ended");

  }

  /* =====================================
     12. SPEECH RECOGNITION
  ===================================== */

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

        setVoiceStatus(
          "Listening... Speak now",
          true
        );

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

        const success =
          await sendMessage(transcript, true);

        if (
          success &&
          voiceSession &&
          currentSession === sessionId
        ) {

          restartTimer = setTimeout(() => {
            startListening();
          }, 800);

        }

      };

      recognition.onend = () => {

        listening = false;

        if (
          voiceSession &&
          !chatBusy &&
          !speaking
        ) {

          clearTimeout(restartTimer);

          restartTimer = setTimeout(() => {
            startListening();
          }, 800);

        }

      };

      recognition.onerror = event => {

        listening = false;

        console.error(
          "Speech recognition error:",
          event.error
        );

        if (!voiceSession) return;

        if (
          event.error === "not-allowed" ||
          event.error === "service-not-allowed"
        ) {

          stopSession();

          setVoiceStatus(
            "Microphone permission denied."
          );

          alert(
            "Allow microphone access in your browser " +
            "site settings, then try again."
          );

        } else if (
          event.error === "audio-capture"
        ) {

          stopSession();

          setVoiceStatus(
            "Microphone not detected."
          );

        } else if (
          event.error === "network"
        ) {

          stopSession();

          setVoiceStatus(
            "Voice network error. Try again."
          );

        }

      };

    } catch (error) {

      console.error(
        "Voice initialization error:",
        error
      );

      setVoiceStatus(
        "Voice initialization failed."
      );

    }

  } else {

    setVoiceStatus(
      "Use Chrome or Edge for voice."
    );

  }

  /* =====================================
     13. VOICE BUTTON CONNECTIONS
  ===================================== */

  startButton.disabled = false;
  endButton.disabled = true;
  micButton.disabled = false;

  startButton.addEventListener(
    "click",
    startSession
  );

  endButton.addEventListener(
    "click",
    stopSession
  );

  micButton.addEventListener("click", () => {

    if (voiceSession) {
      stopSession();
    } else {
      startSession();
    }

  });

  /* =====================================
     14. CLIENT ENQUIRY
  ===================================== */

  if (enquiryForm) {

    enquiryForm.addEventListener("submit", event => {

      event.preventDefault();

      const BUSINESS_EMAIL =
        "YOUR_BUSINESS_EMAIL";

      if (BUSINESS_EMAIL === "YOUR_BUSINESS_EMAIL") {

        formStatus.textContent =
          "Business email is not configured yet.";

        return;

      }

      const name =
        document.getElementById("clientName").value.trim();

      const email =
        document.getElementById("clientEmail").value.trim();

      const service =
        document.getElementById("service").value;

      const message =
        document.getElementById("clientMessage").value.trim();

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

  /* =====================================
     15. ACTIVE NAVIGATION
  ===================================== */

  if ("IntersectionObserver" in window) {

    const sections =
      document.querySelectorAll("main section[id]");

    const navItems =
      document.querySelectorAll(
        ".nav-links a:not(.nav-cta)"
      );

    const observer = new IntersectionObserver(
      entries => {

        entries.forEach(entry => {

          if (entry.isIntersecting) {

            navItems.forEach(link => {

              link.classList.toggle(
                "active",
                link.getAttribute("href") ===
                  "#" + entry.target.id
              );

            });

          }

        });

      },
      {
        rootMargin: "-20% 0px -55% 0px"
      }
    );

    sections.forEach(section => {
      observer.observe(section);
    });

  }

  /* =====================================
     16. SCROLL REVEAL
  ===================================== */

  const revealItems =
    document.querySelectorAll(
      ".card, .project-card"
    );

  if ("IntersectionObserver" in window) {

    const revealObserver =
      new IntersectionObserver(entries => {

        entries.forEach(entry => {

          if (entry.isIntersecting) {

            entry.target.classList.add("visible");

            revealObserver.unobserve(entry.target);

          }

        });

      }, {
        threshold: 0.1
      });

    revealItems.forEach(item => {
      revealObserver.observe(item);
    });

  } else {

    revealItems.forEach(item => {
      item.classList.add("visible");
    });

  }

  /* =====================================
     17. ESCAPE KEY
  ===================================== */

  document.addEventListener("keydown", event => {

    if (event.key === "Escape") {

      if (navLinks) {
        navLinks.classList.remove("open");
      }

      if (menuBtn) {

        menuBtn.setAttribute(
          "aria-expanded",
          "false"
        );

        menuBtn.textContent = "☰";

      }

      if (voiceSession) {
        stopSession();
      }

    }

  });

  console.log(
    "VOXORA AI: Esha assistant initialized."
  );

});
