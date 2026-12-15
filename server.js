
const express = require("express");
const OpenAI = require("openai");

const app = express();
app.use(express.json());

// Health check
app.get("/", (req, res) => {
  res.send("Slang API is running.");
});

// API KEY
const API_KEY = process.env.GROQ_API_KEY;

if (!API_KEY) {
  console.error("ERROR: Missing GROQ_API_KEY");
}

// Groq client
const client = new OpenAI({
  apiKey: API_KEY,
  baseURL: "https://api.groq.com/openai/v1"
});

// Translate route
app.get("/translate", async (req, res) => {
  try {
    const text = req.query.text;

    if (!text || !text.trim()) {
      return res.status(400).send("error: no text provided");
    }

    if (!API_KEY) {
      return res.status(500).send("error: missing api key");
    }

    const response = await client.chat.completions.create({
      model: "openai/gpt-oss-120b",

      reasoning_effort: "low",
      include_reasoning: false,

      temperature: 0.7,
      top_p: 0.95,
      max_completion_tokens: 300,

      messages: [
        {
          role: "system",
          content: `
YOU ARE A NATURAL ENGLISH SLANG TRANSLATOR.

RULES:
- Convert Indonesian into natural conversational English slang.
- Never use formal English.
- Never use quotation marks.
- Never use abbreviations like u, r, 4 or 2.
- Always write complete words.
- Maximum one short sentence.
- No explanations.
- No formatting.
- No emojis.

STYLE:
- Natural everyday conversation.
- Casual street slang.
- Human sounding English.

EXAMPLES:

lu ngapain disini
-> Yo, what are you doing here?

gua mau pergi
-> I am out of here right now.

jangan ganggu aku
-> Do not mess with me.

kalian pergi saja
-> Yall better leave right now.

Return ONLY the translated sentence.
`
        },
        {
          role: "user",
          content: text
        }
      ]
    });

    const message = response?.choices?.[0]?.message;

    const output = typeof message?.content === "string"
      ? message.content.trim()
      : "";

    console.log("Groq finish reason:", response?.choices?.[0]?.finish_reason);
    console.log("Groq output:", output);

    if (!output) {
      console.error("Empty output. Message:", message);
      return res.status(502).send("error: empty response from model");
    }

    const cleanOutput = output.replace(/["']/g, "").trim();

    return res.status(200).send(cleanOutput);

  } catch (err) {
    console.error("GROQ ERROR:", {
      message: err.message,
      status: err.status,
      code: err.code
    });

    return res.status(500).send("error: api failed");
  }
});

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});
