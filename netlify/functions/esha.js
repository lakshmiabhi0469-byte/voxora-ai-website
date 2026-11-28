
/* VOXORA AI - ESHA RECEPTIONIST */

const MODEL = "gemini-3.8-flash";

const SYSTEM_INSTRUCTION = `
You are Esha, a friendly and professional AI receptionist
for a fictional interior design company.

Welcome customers warmly.
Answer general interior design questions.
Ask about project type, location, preferred style and budget.
Collect enquiry details conversationally.
Help with appointment enquiries.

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
      body: JSON.stringify({ error: "Method not allowed" })
    };
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: "Gemini API key is missing." })
      };
    }

    const { messages } = JSON.parse(event.body || "{}");

    if (!Array.isArray(messages) || messages.length === 0) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "No messages provided." })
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

    let data;
    let lastStatus = 503;

    // Two attempts, each limited to 7 seconds.
    for (let attempt = 1; attempt <= 2; attempt++) {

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
            signal: AbortSignal.timeout(7000)
          }
        );

        data = await response.json().catch(() => ({}));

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
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ reply })
          };
        }

        lastStatus = response.status;

        console.error("Gemini response:", response.status, data);

        // Retry only temporary server errors.
        if (![500, 502, 503, 504].includes(response.status)) {
          break;
        }

      } catch (error) {
        console.error("Gemini request attempt:", attempt, error.message);

        lastStatus = error.name === "TimeoutError" ||
                     error.name === "AbortError" ? 504 : 503;
      }

      if (attempt < 2) {
        await wait(500);
      }
    }

    return {
      statusCode: lastStatus === 504 ? 504 : 503,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        error: lastStatus === 504
          ? "Esha's AI service took too long to respond. Please try again."
          : "Esha is temporarily busy. Please try again shortly."
      })
    };

  } catch (error) {
    console.error("Esha function error:", error);

    return {
      statusCode: 500,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        error: "Something went wrong. Please try again."
      })
    };
  }
};
