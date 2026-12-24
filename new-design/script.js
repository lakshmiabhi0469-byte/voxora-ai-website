
/* VOXORA AI — ESHA VOICE + CHAT */

document.addEventListener("DOMContentLoaded", () => {

  const $ = id => document.getElementById(id);

  const WORKER_URL =
    "https://voxora-ai-backend.lakshmiabhi0469.workers.dev/";

  const WHATSAPP = "917975511818";

  /* NAVIGATION */

  const menu = $("menuToggle");
  const nav = $("navMenu");

  function closeMenu() {
    nav.classList.remove("active");
    menu.setAttribute("aria-expanded", "false");
  }

  menu.addEventListener("click", () => {
    const open = nav.classList.toggle("active");
    menu.setAttribute("aria-expanded", String(open));
  });

  nav.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeMenu();
  });

  function updateNavigation() {
    let current = "home";

    document.querySelectorAll("main section[id]")
      .forEach(section => {
        if (section.getBoundingClientRect().top < 180) {
          current = section.id;
        }
      });

    nav.querySelectorAll(".nav-link").forEach(link => {
      link.classList.toggle(
        "active",
        link.getAttribute("href") === "#" + current
      );
    });
  }

  window.addEventListener("scroll", updateNavigation, {
    passive: true
  });

  updateNavigation();

  /* SCROLL EFFECTS */

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    document.querySelectorAll(".reveal").forEach(el => {
      observer.observe(el);
    });
  }

  $("year").textContent = new Date().getFullYear();

  /* ESHA ELEMENTS */

  const messages = $("chatMessages");
  const form = $("chatForm");
  const input = $("chatInput");

  const mic = $("eshaMic");
  const start = $("eshaStart");
  const stop = $("eshaEnd");
  const status = $("eshaStatus");
  const panel = document.querySelector(".esha-voice-panel");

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
      "Hi! I'm Esha, your AI interior design enquiry " +
      "assistant. I can help you explore design ideas " +
      "and collect your project requirements. " +
      "How can I help you today?"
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

  /* AI BACKEND */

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
        throw new Error("Empty AI response");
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

  /* TEXT CHAT */

  form.addEventListener("submit", event => {
    event.preventDefault();

    const message = input.value.trim();

    if (!message || busy) return;

    input.value = "";
    stopVoice();
    sendMessage(message);
  });

  /* VOICE OUTPUT */

  function speakReply(text) {
    if (!speech || !voiceMode) {
      setStatus("Text reply available");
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
      voices.find(v => v.lang === "en-US") ||
      voices.find(v => v.lang.startsWith("en"));

    if (voice) utterance.voice = voice;

    speaking = true;
    panel.classList.add("speaking");
    setStatus("Esha is speaking...");

    utterance.onend = () => {
      if (turn !== voiceTurn) return;

      speaking = false;
      panel.classList.remove("speaking");

      if (voiceMode) {
        timer = setTimeout(startListening, 700);
      }
    };

    utterance.onerror = () => {
      if (turn !== voiceTurn) return;

      stopVoice();
      setStatus("Voice output unavailable");
    };

    speech.speak(utterance);
  }

  /* MICROPHONE INPUT */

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
        setStatus("Microphone unavailable. Try again.");
      }
    };

    recognition.onend = () => {
      listening = false;
      panel.classList.remove("listening");

      if (voiceMode && !busy && !speaking) {
        setStatus("Press Start to listen again");
        voiceMode = false;
      }
    };
  }

  /* VOICE CONTROLS */

  function startListening() {
    if (!recognition) {
      setStatus("Use Chrome or Edge for voice");
      return;
    }

    if (!voiceMode || listening || speaking || busy) {
      return;
    }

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

    panel.classList.remove("listening", "speaking");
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

  /* NEW CONVERSATION */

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

  /* WHATSAPP CONTACT */

  const defaultMessage =
    "Hello VOXORA AI! I am interested in your " +
    "AI automation services. I would like to " +
    "discuss my business requirements.";

  $("whatsappLink").href =
    "https://wa.me/" + WHATSAPP +
    "?text=" + encodeURIComponent(defaultMessage);

  $("enquiryForm").addEventListener("submit", event => {
    event.preventDefault();

    const name = $("clientName").value.trim();
    const business = $("businessName").value.trim();
    const phone = $("clientPhone").value.trim();
    const service = $("serviceType").value;
    const requirements = $("clientMessage").value.trim();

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
      "https://wa.me/" + WHATSAPP +
      "?text=" + encodeURIComponent(message);

    $("formStatus").textContent =
      "Opening WhatsApp. Please send the prepared message.";

    window.open(url, "_blank", "noopener,noreferrer");
  });

});
