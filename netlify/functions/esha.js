
/* =========================================
   VOXORA AI - ESHA AI RECEPTIONIST
   Single Gemini request with shorter timeout
   ========================================= */

const MODEL = "gemini-3.8-flash";
const REQUEST_TIMEOUT = 12000;

const SYSTEM_INSTRUCTION = `
You are Esha, a friendly and professional AI receptionist
for a fictional interior design company.

Your responsibilities:
- Welcome customers warmly.
- Answer general interior design questions.
- Ask about project type, location, preferred style and budget.
- Collect enquiry details conversationally.
- Help customers with appointment enquiries.

Be natural, polite, concise and helpful.
Ask one question at a time.
Never invent prices, appointments or company policies.
Be transparent that you are an AI assistant.
Never claim an appointment is confirmed.
`;

exports.handler = async (event) => {

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({
        error: "Method not allowed"
      })
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: "Gemini API key is not configured."
      })
    };
  }

  let messages;

  try {
    ({ messages } = JSON.parse(event.body || "{}"));
  } catch {
    return {
      statusCode: 400,
      body: JSON.stringify({
        error: "Invalid request body."
      })
    };
  }

  if (!Array.isArray(messages) || messages.length === 0) {
    return {
      statusCode: 400,
      body: JSON.stringify({
        error: "No messages provided."
      })
    };
  }

  const contents = messages.slice(-12).map(msg => ({
    role: msg.role === "assistant" ? "model" : "user",
    parts: [{
      text: String(msg.content || "").slice(0, 1500)
    }]
  }));

  const requestBody = {
    systemInstruction: {
      parts: [{
        text: SYSTEM_INSTRUCTION
      }]
    },
    contents,
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 300
    }
  };

  const controller = new AbortController();

  const timeoutId = setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT
  );

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal
      }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      console.error("Gemini API error:", response.status, data);

      return {
        statusCode: response.status,
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          error: "Esha's AI service is temporarily unavailable.",
          diagnostic: data.error?.message || "Gemini request failed.",
          upstreamStatus: response.status
        })
      };
    }

    const reply = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!reply) {
      return {
        statusCode: 502,
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          error: "Gemini returned an empty response."
        })
      };
    }

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        reply
      })
    };

  } catch (error) {
    const timedOut = error.name === "AbortError";

    console.error("Esha request error:", error.message);

    return {
      statusCode: timedOut ? 504 : 503,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        error: timedOut
          ? "Gemini took too long to respond. Please try again."
          : "Esha could not connect to Gemini.",
        diagnostic: error.message
      })
    };

  } finally {
    clearTimeout(timeoutId);
  }
};
