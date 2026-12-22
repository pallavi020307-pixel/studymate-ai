const pages = [...document.querySelectorAll(".page")];
function show(id) {
  pages.forEach(page => page.classList.toggle("active", page.id === id));
}
document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => show(button.dataset.page));
});
document.querySelector("#year").textContent = new Date().getFullYear();

const samples = [
  { keys: ["photosynthesis", "plant"], text: "Photosynthesis is how green plants use light energy to make glucose from water and carbon dioxide. Chlorophyll absorbs light; oxygen is released as a by-product." },
  { keys: ["derivative", "calculus"], text: "A derivative measures the instantaneous rate of change of a function. Geometrically, it is the slope of the tangent to the curve at a point." },
  { keys: ["revision", "study plan"], text: "Try a 25-minute focus session: choose one topic, recall what you know without notes, check gaps, then solve a few questions and review mistakes." }
];
function escapeHtml(value) {
  return value.replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}
document.querySelector("#chatForm").addEventListener("submit", event => {
  event.preventDefault();
  const input = document.querySelector("#question");
  const question = input.value.trim();
  if (!question) return;
  const answer = samples.find(item =>
    item.keys.some(key => question.toLowerCase().includes(key))
  )?.text || "This preview does not have a live AI connection yet. Try asking about photosynthesis, derivatives, or a revision plan. A secure AI service is required for open-ended answers.";
  document.querySelector("#chat").innerHTML =
    '<div class="bubble"><b>You:</b> ' + escapeHtml(question) + '</div>' +
    '<div class="bubble"><b>StudyMate:</b> ' + escapeHtml(answer) + '</div>';
  input.value = "";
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
