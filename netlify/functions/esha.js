
/* =========================================
   VOXORA AI - ESHA AI RECEPTIONIST
   Gemini API with automatic retries
   ========================================= */

const MODEL = "gemini-3.8-flash";
const MAX_ATTEMPTS = 3;

const wait = (ms) =>
  new Promise(resolve => setTimeout(resolve, ms));

const SYSTEM_INSTRUCTION = `
You are Esha, a friendly and professional AI receptionist
for a fictional interior design company.

Your responsibilities:
- Welcome customers warmly.
- Answer general interior design questions.
- Ask about project type, location, preferred style
  and budget.
- Collect enquiry details conversationally.
- Help customers with appointment enquiries.

Be natural, polite, concise and helpful.
Ask one question at a time.
Never invent prices, appointments, company policies
or contact details.
Be transparent that you are an AI assistant.
If information is unavailable, say so honestly.
Do not claim an appointment is confirmed.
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

  try {

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error("Gemini API key is not configured.");
    }

    const { messages } = JSON.parse(event.body || "{}");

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
        parts: [{ text: SYSTEM_INSTRUCTION }]
      },
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 300
      }
    };

    let response;
    let data;

    // Retry temporary server errors automatically.
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {

      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
          },
          body: JSON.stringify(requestBody)
        }
      );

      data = await response.json().catch(() => ({}));

      if (response.ok) {
        break;
      }

      const temporaryError = [500, 502, 503, 504]
        .includes(response.status);

      if (temporaryError && attempt < MAX_ATTEMPTS) {

        const delay = 1000 * (2 ** (attempt - 1));
        const jitter = Math.floor(Math.random() * 500);

        console.log(
          `Gemini temporary error ${response.status}. ` +
          `Retrying attempt ${attempt + 1}/${MAX_ATTEMPTS}.`
        );

        await wait(delay + jitter);
        continue;
      }

      console.error("Gemini API error:", data);

      return {
        statusCode: response.status === 503 ? 503 : 502,
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          error: response.status === 503
            ? "Esha is temporarily busy. Please try again shortly."
            : "Esha could not connect to the AI service."
        })
      };
    }

    const reply = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!reply) {
      throw new Error("No response received from Gemini.");
    }

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ reply })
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
