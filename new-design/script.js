/* =========================================
   VOXORA AI
   ESHA VOICE + CHAT ASSISTANT
   FUNCTIONAL UPDATE — ORIGINAL UI PRESERVED
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  const WORKER_URL =
    "https://voxora-ai-backend.lakshmiabhi0469.workers.dev/";

  const WHATSAPP = "917975511818";

  /* ELEMENTS */

  const menuBtn = document.getElementById("menuBtn");
  const navLinks = document.getElementById("navLinks");

  const chatMessages = document.getElementById("chatMessages");
  const chatForm = document.getElementById("chatForm");
  const chatInput = document.getElementById("chatInput");
  const resetChat = document.getElementById("resetChat");

  const micBtn = document.getElementById("eshaMic");
  const startBtn = document.getElementById("eshaStart");
  const stopBtn = document.getElementById("eshaEnd");
  const status = document.getElementById("eshaStatus");

  const enquiryForm = document.getElementById("enquiryForm");
  const formStatus = document.getElementById("formStatus");

  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  const speech = window.speechSynthesis;

  let history = [];
  let busy = false;
  let voiceMode = false;
  let listening = false;
  let recognition = null;
  let session = 0;
  let controller = null;
  let voiceTurn = 0;
  let speaking = false;
  let listenTimer = null;

  /* =====================================
     1. MOBILE NAVIGATION
  ===================================== */

  menuBtn.addEventListener("click", () => {

    const open = navLinks.classList.toggle("open");

    menuBtn.setAttribute(
      "aria-expanded",
      String(open)
    );

  });

  navLinks.querySelectorAll("a").forEach(link => {

    link.addEventListener("click", () => {

      navLinks.classList.remove("open");

      menuBtn.setAttribute(
        "aria-expanded",
        "false"
      );

    });

  });

  /* =====================================
     2. CHAT INTERFACE
  ===================================== */

  function addMessage(role, message) {

    const bubble = document.createElement("div");

    bubble.className =
      "message " + (role === "user" ? "user" : "ai");

    bubble.textContent = message;

    chatMessages.appendChild(bubble);

    chatMessages.scrollTop =
      chatMessages.scrollHeight;

  }

  function welcome() {

    addMessage(
      "assistant",
      "Hi! I'm Esha, your AI interior design enquiry assistant. " +
      "I can help you explore design ideas and collect your project requirements. " +
      "How can I help you today?"
    );

  }

  function setStatus(message) {

    status.textContent = message;

  }

  function setBusy(value) {

    busy = value;

    chatInput.disabled = value;

    chatForm.querySelector("button").disabled = value;

    startBtn.disabled = value;

  }

  function remember(role, content) {

    history.push({
      role: role,
      content: content
    });

    history = history.slice(-40);

  }

  welcome();

  /* =====================================
     3. AI CHAT REQUEST
  ===================================== */

  async function sendMessage(message) {

    const clean = message.trim();

    if (!clean || busy) return;

    const currentSession = session;

    addMessage("user", clean);

    const previousHistory = history.slice(-40);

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

          message: clean,

          history: previousHistory

        })

      });

      if (!response.ok) {

        throw new Error(
          "Assistant connection failed"
        );

      }

      const data = await response.json();

      if (currentSession !== session) return;

      const reply =
        typeof data.reply === "string"
          ? data.reply.trim()
          : "";

      if (!reply) {

        throw new Error("Empty AI response");

      }

      remember("user", clean);

      remember("assistant", reply);

      addMessage("assistant", reply);

      if (voiceMode) {

        speakReply(reply);

      } else {

        setStatus("Ready");

      }

    } catch (error) {

      if (currentSession !== session) return;

      if (error.name === "AbortError") return;

      console.error(error);

      addMessage(
        "assistant",
        "Sorry, I couldn't connect right now. Please try again."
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
     4. TEXT CHAT
  ===================================== */

  chatForm.addEventListener("submit", event => {

    event.preventDefault();

    const message = chatInput.value.trim();

    if (!message || busy) return;

    chatInput.value = "";

    stopVoice();

    sendMessage(message);

  });

  /* =====================================
     5. VOICE OUTPUT
  ===================================== */

  function speakReply(message) {

    if (!speech || !voiceMode) {

      setStatus("Text reply available");

      return;

    }

    const currentTurn = ++voiceTurn;

    speech.cancel();

    const utterance =
      new SpeechSynthesisUtterance(message);

    utterance.lang = "en-IN";

    utterance.rate = 0.95;

    utterance.pitch = 1;

    const voices = speech.getVoices();

    const voice =

      voices.find(v => v.lang === "en-IN") ||

      voices.find(v => v.lang === "en-GB") ||

      voices.find(v => v.lang === "en-US") ||

      voices.find(v => v.lang.startsWith("en"));

    if (voice) {

      utterance.voice = voice;

    }

    utterance.onstart = () => {

      if (currentTurn !== voiceTurn) return;

      speaking = true;

      setStatus("Esha is speaking...");

    };

    utterance.onend = () => {

      if (currentTurn !== voiceTurn) return;

      speaking = false;

      if (voiceMode) {

        listenTimer = setTimeout(() => {

          if (voiceMode) startListening();

        }, 600);

      }

    };

    utterance.onerror = () => {

      if (currentTurn !== voiceTurn) return;

      speaking = false;

      if (voiceMode) {

        stopVoice();

        setStatus("Voice output unavailable");

      }

    };

    speaking = true;

    speech.speak(utterance);

  }

  /* =====================================
     6. MICROPHONE INPUT
  ===================================== */

  if (SpeechRecognition) {

    recognition = new SpeechRecognition();

    recognition.lang = "en-IN";

    recognition.continuous = false;

    recognition.interimResults = false;

    recognition.onstart = () => {

      if (!voiceMode) {

        recognition.abort();

        return;

      }

      listening = true;

      micBtn.classList.add("listening");

      setStatus("Listening...");

    };

    recognition.onresult = event => {

      if (!voiceMode || busy || speaking) return;

      const result =
        event.results[event.results.length - 1];

      if (!result.isFinal) return;

      const message =
        result[0].transcript.trim();

      listening = false;

      micBtn.classList.remove("listening");

      try {

        recognition.stop();

      } catch (error) {}

      if (message) {

        sendMessage(message);

      }

    };

    recognition.onerror = event => {

      listening = false;

      micBtn.classList.remove("listening");

      if (event.error === "aborted") return;

      voiceMode = false;

      if (event.error === "not-allowed") {

        setStatus("Allow microphone access");

      } else if (event.error === "no-speech") {

        setStatus("No speech detected. Press Start.");

      } else {

        setStatus("Microphone unavailable. Try again.");

      }

    };

    recognition.onend = () => {

      listening = false;

      micBtn.classList.remove("listening");

      if (voiceMode && !busy && !speaking) {

        setStatus("Ready to listen");

      }

    };

  }

  /* =====================================
     7. VOICE CONTROLS
  ===================================== */

  function startListening() {

    if (!recognition) {

      setStatus("Try Chrome or Edge for voice input");

      return;

    }

    if (
      !voiceMode ||
      listening ||
      busy ||
      speaking
    ) return;

    try {

      listening = true;

      setStatus("Starting microphone...");

      recognition.start();

    } catch (error) {

      listening = false;

      voiceMode = false;

      setStatus("Please press Start again");

    }

  }

  function startVoice() {

    if (busy || voiceMode) return;

    if (!recognition) {

      setStatus("Try Chrome or Edge for voice input");

      return;

    }

    if (!speech) {

      setStatus("Speech output is not supported");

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

    clearTimeout(listenTimer);

    if (recognition) {

      try {

        recognition.abort();

      } catch (error) {}

    }

    if (speech) {

      speech.cancel();

    }

    micBtn.classList.remove("listening");

    setStatus("Voice stopped");

  }

  startBtn.addEventListener("click", startVoice);

  stopBtn.addEventListener("click", stopVoice);

  micBtn.addEventListener("click", () => {

    if (voiceMode) {

      stopVoice();

    } else {

      startVoice();

    }

  });

  /* =====================================
     8. NEW CONVERSATION
  ===================================== */

  resetChat.addEventListener("click", () => {

    session++;

    if (controller) {

      controller.abort();

      controller = null;

    }

    stopVoice();

    history = [];

    chatMessages.replaceChildren();

    chatInput.value = "";

    setBusy(false);

    setStatus("Ready to listen");

    welcome();

  });

  /* =====================================
     9. WHATSAPP CLIENT ENQUIRY
  ===================================== */

  enquiryForm.addEventListener("submit", event => {

    event.preventDefault();

    const name =
      document.getElementById("clientName")
        .value.trim();

    const business =
      document.getElementById("businessName")
        .value.trim();

    const phone =
      document.getElementById("clientPhone")
        .value.trim();

    const service =
      document.getElementById("serviceType")
        .value;

    const requirements =
      document.getElementById("clientMessage")
        .value.trim();

    const message = [

      "Hello VOXORA AI,",

      "",

      "I would like to enquire about your AI services.",

      "",

      "Name: " + name,

      "Business: " + business,

      "Phone: " + phone,

      "Service: " + service,

      "",

      "Project requirements:",

      requirements

    ].join("\n");

    const url =
      "https://wa.me/" +
      WHATSAPP +
      "?text=" +
      encodeURIComponent(message);

    formStatus.textContent =
      "Opening WhatsApp. Please send the prepared message.";

    window.open(
      url,
      "_blank",
      "noopener,noreferrer"
    );

  });

});
