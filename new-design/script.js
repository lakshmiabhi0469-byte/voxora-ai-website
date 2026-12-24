
document.addEventListener("DOMContentLoaded", () => {

  const WORKER_URL =
    "https://voxora-ai-backend.lakshmiabhi0469.workers.dev/";

  const WHATSAPP = "917975511818";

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

  let history = [];
  let busy = false;
  let voiceMode = false;
  let listening = false;
  let recognition = null;
  let session = 0;

  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  const speech = window.speechSynthesis;

  /* MOBILE NAVIGATION */

  menuBtn.addEventListener("click", () => {
    const open = navLinks.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(open));
  });

  navLinks.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      menuBtn.setAttribute("aria-expanded", "false");
    });
  });

  /* CHAT INTERFACE */

  function addMessage(role, message) {
    const bubble = document.createElement("div");

    bubble.className =
      "message " + (role === "user" ? "user" : "ai");

    bubble.textContent = message;

    chatMessages.appendChild(bubble);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  function welcome() {
    addMessage(
      "assistant",
      "Hi! I'm Esha, your AI interior design enquiry assistant. How can I help you today?"
    );
  }

  function setStatus(message) {
    status.textContent = message;
  }

  function setBusy(value) {
    busy = value;
    chatInput.disabled = value;
    chatForm.querySelector("button").disabled = value;
  }

  welcome();

  /* AI CHAT REQUEST */

  async function sendMessage(message) {
    const clean = message.trim();

    if (!clean || busy) return;

    const currentSession = session;

    addMessage("user", clean);

    const previousHistory = history.slice(-30);

    setBusy(true);
    setStatus("Esha is thinking...");

    try {
      const response = await fetch(WORKER_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: clean,
          history: previousHistory
        })
      });

      if (!response.ok) {
        throw new Error("Assistant unavailable");
      }

      const data = await response.json();

      if (currentSession !== session) return;

      const reply =
        typeof data.reply === "string"
          ? data.reply.trim()
          : "";

      if (!reply) {
        throw new Error("Empty reply");
      }

      history.push({
        role: "user",
        content: clean
      });

      history.push({
        role: "assistant",
        content: reply
      });

      history = history.slice(-30);

      addMessage("assistant", reply);

      if (voiceMode) {
        speakReply(reply);
      } else {
        setStatus("Ready");
      }

    } catch (error) {

      if (currentSession !== session) return;

      addMessage(
        "assistant",
        "Sorry, I could not connect right now. Please try again."
      );

      setStatus("Connection unavailable");

      if (voiceMode) {
        stopVoice();
      }

    } finally {

      if (currentSession === session) {
        setBusy(false);
      }

    }
  }

  chatForm.addEventListener("submit", event => {
    event.preventDefault();

    const message = chatInput.value.trim();

    if (!message || busy) return;

    chatInput.value = "";

    stopVoice();
    sendMessage(message);
  });

  /* SPEECH OUTPUT */

  function speakReply(message) {

    if (!speech || !voiceMode) {
      setStatus("Text reply available");
      return;
    }

    speech.cancel();

    const utterance =
      new SpeechSynthesisUtterance(message);

    utterance.lang = "en-IN";
    utterance.rate = 1;
    utterance.pitch = 1;

    const voices = speech.getVoices();

    const voice =
      voices.find(v => v.lang === "en-IN") ||
      voices.find(v => v.lang.startsWith("en"));

    if (voice) utterance.voice = voice;

    utterance.onstart = () => {
      setStatus("Esha is speaking...");
    };

    utterance.onend = () => {
      if (voiceMode) {
        startListening();
      }
    };

    utterance.onerror = () => {
      if (voiceMode) {
        setStatus("Voice output unavailable");
        stopVoice();
      }
    };

    speech.speak(utterance);
  }

  /* MICROPHONE INPUT */

  if (SpeechRecognition) {

    recognition = new SpeechRecognition();

    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      listening = true;
      micBtn.classList.add("listening");
      setStatus("Listening...");
    };

    recognition.onresult = event => {

      const result =
        event.results[event.results.length - 1];

      if (!result.isFinal) return;

      const message = result[0].transcript.trim();

      listening = false;
      micBtn.classList.remove("listening");

      recognition.stop();

      if (message && voiceMode) {
        sendMessage(message);
      }
    };

    recognition.onerror = event => {

      listening = false;
      micBtn.classList.remove("listening");

      if (event.error === "aborted") return;

      voiceMode = false;

      if (event.error === "not-allowed") {
        setStatus("Allow microphone access in browser");
      } else if (event.error === "no-speech") {
        setStatus("No speech detected. Press Start.");
      } else {
        setStatus("Microphone unavailable. Try again.");
      }
    };

    recognition.onend = () => {

      listening = false;
      micBtn.classList.remove("listening");

      if (voiceMode && !busy &&
          (!speech || !speech.speaking)) {
        setStatus("Ready");
      }
    };
  }

  function startListening() {

    if (!recognition) {
      setStatus("Voice input not supported in this browser");
      return;
    }

    if (!voiceMode || listening || busy) return;

    try {
      recognition.start();
      listening = true;
      setStatus("Starting microphone...");
    } catch (error) {
      setStatus("Please press Start again");
    }
  }

  function startVoice() {

    if (busy) return;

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

    if (recognition) {
      try {
        recognition.abort();
      } catch (error) {}
    }

    if (speech) speech.cancel();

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

  /* NEW CONVERSATION */

  resetChat.addEventListener("click", () => {

    session++;
    stopVoice();

    history = [];
    chatMessages.replaceChildren();
    chatInput.value = "";

    setBusy(false);
    setStatus("Ready to listen");

    welcome();
  });

  /* CLIENT ENQUIRY FORM */

  enquiryForm.addEventListener("submit", event => {

    event.preventDefault();

    const name =
      document.getElementById("clientName").value.trim();

    const business =
      document.getElementById("businessName").value.trim();

    const phone =
      document.getElementById("clientPhone").value.trim();

    const service =
      document.getElementById("serviceType").value;

    const requirements =
      document.getElementById("clientMessage").value.trim();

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

    formStatus.textContent =
      "Opening WhatsApp. Please send the prepared message.";

    window.open(url, "_blank", "noopener,noreferrer");
  });

});
