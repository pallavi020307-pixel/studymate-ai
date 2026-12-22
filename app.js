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

chatForm.addEventListener("submit", async event => {
  event.preventDefault();
  const question = chatInput.value.trim();
  if (!question) return;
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
      body: JSON.stringify({ message: question, history: chatHistory })
    });
    const data = await response.json().catch(() => ({}));
    loading.remove();
    if (!response.ok) throw new Error(data.error || "The tutor is temporarily unavailable.");
    addMessage("StudyMate", data.answer);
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
  document.querySelector("#answers").innerHTML = question[1]
    .map((answer, index) => '<button type="button" data-answer="' + index + '">' + escapeHtml(answer) + "</button>")
    .join("");
  document.querySelector("#feedback").textContent = "Choose one answer.";
  const nextButton = document.querySelector("#next");
  nextButton.disabled = true;
  nextButton.textContent = "Next";
  document.querySelectorAll("[data-answer]").forEach(button => {
    button.addEventListener("click", () => {
      if (answered || finished) return;
      answered = true;
      const correct = Number(button.dataset.answer) === question[2];
      if (correct) score++;
      document.querySelector("#feedback").textContent = correct
        ? "Correct!"
        : "Not quite. Correct answer: " + question[1][question[2]];
      document.querySelectorAll("[data-answer]").forEach(option => option.disabled = true);
      nextButton.disabled = false;
      if (questionIndex === questions.length - 1) nextButton.textContent = "Finish quiz";
    });
  });
}

function updateProgress() {
  const history = JSON.parse(localStorage.getItem("sm-progress") || "[]");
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
  if (finished || !answered) return;
  if (questionIndex < questions.length - 1) {
    questionIndex++;
    answered = false;
    renderQuestion();
    return;
  }
  finished = true;
  const history = JSON.parse(localStorage.getItem("sm-progress") || "[]");
  history.push({ score, date: new Date().toLocaleDateString() });
  localStorage.setItem("sm-progress", JSON.stringify(history));
  document.querySelector("#qText").textContent = "Quiz complete! Score: " + score + "/5";
  document.querySelector("#answers").innerHTML = "";
  document.querySelector("#feedback").textContent = "Nice work. Try again to improve.";
  const nextButton = document.querySelector("#next");
  nextButton.disabled = false;
  nextButton.textContent = "Restart quiz";
  updateProgress();
});
document.querySelector("#next").addEventListener("click", () => {
  if (finished) startQuiz();
});
document.querySelector("#reset").addEventListener("click", () => {
  localStorage.removeItem("sm-progress");
  updateProgress();
});
updateProgress();
startQuiz();
