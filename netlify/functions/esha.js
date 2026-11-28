
/* =========================================
   VOXORA AI - ESHA AI RECEPTIONIST
   Gemini API with diagnostic error details
   ========================================= */

const MODEL = "gemini-3.8-flash";
const MAX_ATTEMPTS = 2;
const REQUEST_TIMEOUT = 15000;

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

const wait = ms =>
  new Promise(resolve => setTimeout(resolve, ms));

exports.handler = async (event) => {

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({
        error: "Method not allowed"
      })
    };
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return {
        statusCode: 500,
        headers: {
          "Content-Type": "application/json"
        },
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

    let lastError = null;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {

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

        if (response.ok) {

          const reply = data.candidates?.[0]?.content?.parts
            ?.map(part => part.text || "")
            .join("")
            .trim();

          if (!reply) {
            throw new Error("Gemini returned an empty response.");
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
        }

        console.error("Gemini API error:", response.status, data);

        lastError = {
          status: response.status,
          message: data.error?.message || "Gemini request failed."
        };

        if (![500, 502, 503, 504].includes(response.status)) {
          break;
        }

      } catch (error) {

        lastError = {
          status: error.name === "AbortError" ? 504 : 503,
          message: error.message
        };

        console.error("Esha request error:", error.message);

      } finally {
        clearTimeout(timeoutId);
      }

      if (attempt < MAX_ATTEMPTS) {
        await wait(500);
      }
    }

    const timedOut = lastError?.status === 504;

    return {
      statusCode: timedOut ? 504 : 503,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        error: timedOut
          ? "Esha's AI service took too long to respond."
          : "Esha is temporarily busy.",
        diagnostic: lastError?.message || "No error details available",
        upstreamStatus: lastError?.status || "Unknown"
      })
    };

  } catch (error) {

    console.error("Esha function error:", error);

    return {
      statusCode: 500,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        error: "Something went wrong. Please try again."
      })
    };
  }
};
