const pages = [...document.querySelectorAll(".page")];
function show(id) {
  pages.forEach(page => page.classList.toggle("active", page.id === id));
}
document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => show(button.dataset.page));
});
document.querySelector("#year").textContent = new Date().getFullYear();

const chatForm = document.querySelector("#chatForm");
const chatInput = document.querySelector("#question");
const chatBox = document.querySelector("#chat");
const subjectSelect = document.querySelector("#subject");
const levelSelect = document.querySelector("#level");
const chatHistory = [];

function addMessage(label, text, className = "bubble") {
  const bubble = document.createElement("div");
  bubble.className = className;
  const heading = document.createElement("b");
  heading.textContent = label + ": ";
  const body = document.createElement("span");
  body.textContent = text;
  bubble.append(heading, body);
  chatBox.appendChild(bubble);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function addAssistantMessage(text) {
  const bubble = document.createElement("div");
  bubble.className = "bubble assistant-bubble";
  const heading = document.createElement("b");
  heading.textContent = "StudyMate: ";
  const body = document.createElement("div");
  body.className = "markdown-content";

  // Render model answers as Markdown, then sanitize before inserting HTML.
  if (window.marked && window.DOMPurify) {
    const parsed = window.marked.parse(String(text), { gfm: true, breaks: true });
    body.innerHTML = window.DOMPurify.sanitize(parsed);
    if (window.renderMathInElement) {
      window.renderMathInElement(body, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "\\\\[", right: "\\\\]", display: true },
          { left: "\\\\(", right: "\\\\)", display: false },
          { left: "$", right: "$", display: false }
        ],
        throwOnError: false,
        ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"]
      });
    }
  } else {
    body.textContent = String(text);
  }

  bubble.append(heading, body);
  chatBox.appendChild(bubble);
  chatBox.scrollTop = chatBox.scrollHeight;
}

chatForm.addEventListener("submit", async event => {
  event.preventDefault();
  const question = chatInput.value.trim();
  if (!question) return;
  if (question.length > 4000) {
    addMessage("Notice", "Please keep each question under 4,000 characters.");
    return;
  }
  chatInput.value = "";
  addMessage("You", question);
  const submitButton = chatForm.querySelector("button");
  submitButton.disabled = true;
  submitButton.textContent = "Thinking…";
  const loading = document.createElement("div");
  loading.className = "bubble";
  loading.textContent = "StudyMate is preparing an explanation…";
  chatBox.appendChild(loading);
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: question, history: chatHistory, subject: subjectSelect.value, level: levelSelect.value })
    });
    const data = await response.json().catch(() => ({}));
    loading.remove();
    if (!response.ok) throw new Error(data.error || "The tutor is temporarily unavailable.");
    addAssistantMessage(data.answer);
    chatHistory.push({ role: "user", text: question }, { role: "model", text: data.answer });
    if (chatHistory.length > 8) chatHistory.splice(0, chatHistory.length - 8);
  } catch (error) {
    loading.remove();
    addMessage("Notice", error.message || "Could not connect. Please try again.");
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Ask";
    chatInput.focus();
  }
});

const questions = [
  ["Which gas do plants absorb for photosynthesis?", ["Oxygen", "Carbon dioxide", "Nitrogen"], 1],
  ["What is 12 × 8?", ["86", "96", "108"], 1],
  ["What is the derivative of x²?", ["x", "2x", "x³"], 1],
  ["Which is the largest ocean?", ["Atlantic", "Indian", "Pacific"], 2],
  ["What does a thesis statement express?", ["Main argument", "Book title", "Page number"], 0]
];
let questionIndex = 0;
let score = 0;
let answered = false;
let finished = false;

function renderQuestion() {
  const question = questions[questionIndex];
  document.querySelector("#qText").textContent = (questionIndex + 1) + ". " + question[0];
  const answers = document.querySelector("#answers");
  answers.replaceChildren();
  question[1].forEach((answer, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.answer = String(index);
    button.textContent = answer;
    button.addEventListener("click", () => {
      if (answered || finished) return;
      answered = true;
      const correct = index === question[2];
      if (correct) score++;
      document.querySelector("#feedback").textContent = correct
        ? "Correct!"
        : "Not quite. Correct answer: " + question[1][question[2]];
      answers.querySelectorAll("button").forEach(option => option.disabled = true);
      const nextButton = document.querySelector("#next");
      nextButton.disabled = false;
      if (questionIndex === questions.length - 1) nextButton.textContent = "Finish quiz";
    });
    answers.appendChild(button);
  });
  document.querySelector("#feedback").textContent = "Choose one answer.";
  const nextButton = document.querySelector("#next");
  nextButton.disabled = true;
  nextButton.textContent = "Next";
}

function readProgress() {
  try {
    const value = JSON.parse(localStorage.getItem("sm-progress") || "[]");
    return Array.isArray(value)
      ? value.filter(item => item && Number.isFinite(item.score) && item.score >= 0 && item.score <= 5)
      : [];
  } catch {
    return [];
  }
}

function updateProgress() {
  const history = readProgress();
  document.querySelector("#attempts").textContent = history.length;
  document.querySelector("#best").textContent = history.length
    ? Math.max(...history.map(item => item.score)) + "/5" : "—";
  document.querySelector("#correct").textContent =
    history.reduce((total, item) => total + item.score, 0);
}

function startQuiz() {
  questionIndex = 0;
  score = 0;
  answered = false;
  finished = false;
  renderQuestion();
}

document.querySelector("#next").addEventListener("click", () => {
  if (finished) {
    startQuiz();
    return;
  }
  if (!answered) return;
  if (questionIndex < questions.length - 1) {
    questionIndex++;
    answered = false;
    renderQuestion();
    return;
  }
  finished = true;
  const history = readProgress();
  history.push({ score, date: new Date().toLocaleDateString() });
  try {
    localStorage.setItem("sm-progress", JSON.stringify(history));
  } catch {
    document.querySelector("#feedback").textContent =
      "Quiz complete, but this browser could not save your progress.";
  }
  document.querySelector("#qText").textContent = "Quiz complete! Score: " + score + "/5";
  document.querySelector("#answers").replaceChildren();
  if (document.querySelector("#feedback").textContent !==
      "Quiz complete, but this browser could not save your progress.") {
    document.querySelector("#feedback").textContent = "Nice work. Try again to improve.";
  }
  const nextButton = document.querySelector("#next");
  nextButton.disabled = false;
  nextButton.textContent = "Restart quiz";
  updateProgress();
});
document.querySelector("#reset").addEventListener("click", () => {
  try {
    localStorage.removeItem("sm-progress");
  } catch {
    document.querySelector("#feedback").textContent = "This browser did not allow progress to be reset.";
  }
  updateProgress();
});
updateProgress();
startQuiz();
