export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use POST for tutor questions." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: "The AI tutor is not configured yet. The app owner must add GEMINI_API_KEY in Vercel."
    });
  }

  const body = req.body || {};
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const history = Array.isArray(body.history) ? body.history.slice(-8) : [];

  if (!message) return res.status(400).json({ error: "Please enter a question." });
  if (message.length > 4000) {
    return res.status(400).json({ error: "Please keep each question under 4,000 characters." });
  }

  const contents = [];
  for (const item of history) {
    if (!item || !["user", "model"].includes(item.role) || typeof item.text !== "string") continue;
    contents.push({
      role: item.role,
      parts: [{ text: item.text.slice(0, 4000) }]
    });
  }
  contents.push({ role: "user", parts: [{ text: message }] });

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: "You are StudyMate AI, a patient, accurate learning tutor for school and college learners. Explain concepts step by step in clear, age-appropriate language. Ask a short clarifying question if the prompt is unclear. For maths and science, show working and units. Encourage learning rather than simply giving answers. If uncertain, say so; never invent facts, citations, exam rules, or guarantees. Do not request personal information. Keep answers focused and use simple formatting."
            }]
          },
          contents,
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 700
          }
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      console.error("Gemini API error:", response.status, data?.error?.message || "unknown");
      return res.status(response.status === 429 ? 429 : 502).json({
        error: response.status === 429
          ? "The AI service is busy or its usage limit was reached. Please try again later."
          : "The AI service could not answer right now. Please try again shortly."
      });
    }

    const answer = (data.candidates || [])
      .flatMap(candidate => candidate.content?.parts || [])
      .map(part => part.text || "")
      .join("\n")
      .trim();

    if (!answer) return res.status(502).json({ error: "The AI returned an empty answer. Please try again." });
    return res.status(200).json({ answer });
  } catch (error) {
    console.error("Tutor request failed:", error?.message || error);
    return res.status(500).json({ error: "Something went wrong. Please try again." });
  }
}