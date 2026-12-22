export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use POST for tutor questions." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: "The AI tutor is temporarily unavailable. Please try again later."
    });
  }

  const body = req.body && typeof req.body === "object" && !Array.isArray(req.body)
    ? req.body
    : {};
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!message) return res.status(400).json({ error: "Please enter a question." });
  if (message.length > 4000) {
    return res.status(400).json({ error: "Please keep each question under 4,000 characters." });
  }

  const allowedSubjects = ["General", "Mathematics", "Physics", "Chemistry", "Biology", "English", "History", "Geography", "Computer Science", "Economics"];
  const subject = allowedSubjects.includes(body.subject) ? body.subject : "General";
  const allowedLevels = ["school", "college", "beginner"];
  const level = allowedLevels.includes(body.level) ? body.level : "school";

  const suppliedHistory = Array.isArray(body.history) ? body.history.slice(-8) : [];
  const history = [];
  let historyChars = 0;

  for (const item of suppliedHistory) {
    if (!item || !["user", "model"].includes(item.role) || typeof item.text !== "string") continue;
    const text = item.text.trim().slice(0, 2000);
    if (!text) continue;
    if (historyChars + text.length > 8000) break;
    history.push({ role: item.role, parts: [{ text }] });
    historyChars += text.length;
  }

  const contents = [...history, { role: "user", parts: [{ text: message }] }];

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    let response;
    let data;
    try {
      const requestBody = JSON.stringify({
        systemInstruction: {
          parts: [{
            text: "You are StudyMate AI, a general-purpose academic tutor for school and college learners. You can answer questions across all school and college subjects, including science, mathematics, languages, social science, computer science, and general knowledge. Do not restrict yourself to photosynthesis or to any single subject or topic. Answer the exact question the learner asks, whatever the subject or topic, unless it is unsafe or outside your reliable knowledge. Explain concepts step by step in clear, age-appropriate language. Ask a short clarifying question if the prompt is unclear. For maths and science, show working and units. Encourage learning rather than simply giving answers. If uncertain, say so; never invent facts, citations, exam rules, or guarantees. Do not request personal information. Keep answers focused and use simple formatting.\nLearner preference: subject=" + subject + "; level=" + level + ". Use this to tailor explanations, but still answer questions from any subject."
          }]
        },
        contents,
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 1100
        }
      });

      for (let attempt = 0; attempt < 2; attempt++) {
        response = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
          {
            method: "POST",
            signal: controller.signal,
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey
            },
            body: requestBody
          }
        );
        data = await response.json().catch(() => ({}));

        // Retry one time for temporary provider overload or rate limiting.
        if (![429, 500, 503].includes(response.status) || attempt === 1) break;
        await new Promise(resolve => setTimeout(resolve, 700));
      }
    } finally {
      clearTimeout(timeout);
    }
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
      .map(part => typeof part.text === "string" ? part.text : "")
      .join("\n")
      .trim();

    if (!answer) {
      return res.status(502).json({ error: "The AI returned an empty answer. Please try again." });
    }
    return res.status(200).json({ answer });
  } catch (error) {
    console.error("Tutor request failed:", error?.name || "Error", error?.message || "unknown");
    return res.status(500).json({
      error: error?.name === "AbortError"
        ? "The tutor is taking too long to respond. Please try again."
        : "Something went wrong. Please try again."
    });
  }
}
