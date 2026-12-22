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

const quizSets = {
  "Mixed Practice": [
    ["Which gas do plants absorb for photosynthesis?", ["Oxygen", "Carbon dioxide", "Nitrogen"], 1],
    ["What is 12 × 8?", ["86", "96", "108"], 1],
    ["What is the derivative of x²?", ["x", "2x", "x³"], 1],
    ["Which is the largest ocean?", ["Atlantic", "Indian", "Pacific"], 2],
    ["What does a thesis statement express?", ["Main argument", "Book title", "Page number"], 0]
  ],
  "Mathematics": [
    ["Solve: 2x + 5 = 15.", ["x = 5", "x = 10", "x = 20"], 0],
    ["What is 15% of 200?", ["15", "20", "30"], 2],
    ["What is the area of a rectangle 6 cm by 4 cm?", ["10 cm²", "20 cm²", "24 cm²"], 2],
    ["What is the value of 3² + 4²?", ["12", "25", "49"], 1],
    ["What is the derivative of x³?", ["x²", "2x", "3x²"], 2]
  ],
  "Physics": [
    ["What is the SI unit of force?", ["Joule", "Newton", "Watt"], 1],
    ["Which quantity is speed multiplied by time?", ["Distance", "Acceleration", "Force"], 0],
    ["What is the approximate speed of light in vacuum?", ["3 × 10⁶ m/s", "3 × 10⁸ m/s", "300 m/s"], 1],
    ["Which device measures electric current?", ["Voltmeter", "Ammeter", "Thermometer"], 1],
    ["Energy due to motion is called…", ["Potential energy", "Kinetic energy", "Chemical energy"], 1]
  ],
  "Chemistry": [
    ["What is the chemical symbol for sodium?", ["S", "Na", "So"], 1],
    ["A solution with pH 3 is…", ["Acidic", "Neutral", "Basic"], 0],
    ["What is the formula of water?", ["CO₂", "H₂O", "O₂"], 1],
    ["Which gas is released when an acid reacts with many metals?", ["Oxygen", "Hydrogen", "Nitrogen"], 1],
    ["How many atoms are in one molecule of CO₂?", ["2", "3", "4"], 1]
  ],
  "Biology": [
    ["Which organelle is the main site of photosynthesis?", ["Mitochondrion", "Chloroplast", "Nucleus"], 1],
    ["What carries genetic information?", ["DNA", "Starch", "Glucose"], 0],
    ["Which blood cells help fight infection?", ["Red blood cells", "White blood cells", "Platelets"], 1],
    ["What is the basic unit of life?", ["Tissue", "Organ", "Cell"], 2],
    ["Which organ pumps blood around the body?", ["Lungs", "Heart", "Kidney"], 1]
  ],
  "History": [
    ["In which year did India gain independence?", ["1942", "1947", "1950"], 1],
    ["Who was the first Mughal emperor in India?", ["Akbar", "Babur", "Shah Jahan"], 1],
    ["The French Revolution began in which year?", ["1789", "1815", "1914"], 0],
    ["Who led the Salt March in 1930?", ["Mahatma Gandhi", "Subhas Chandra Bose", "Jawaharlal Nehru"], 0],
    ["The ancient city of Rome was founded in which country?", ["Greece", "Italy", "Egypt"], 1]
  ],
  "English": [
    ["Which word is a noun?", ["Quickly", "Happiness", "Bright"], 1],
    ["Choose the correct past tense of 'go'.", ["Goed", "Gone", "Went"], 2],
    ["Which is a synonym of 'brief'?", ["Short", "Huge", "Late"], 0],
    ["Identify the adjective: 'The clever student smiled.'", ["Student", "Clever", "Smiled"], 1],
    ["Which punctuation ends a direct question?", ["Comma", "Full stop", "Question mark"], 2]
  ]
};
const quizExplanations = {
  "Mixed Practice": [
    "Plants take in carbon dioxide from the air and use it with water and light to make sugars.",
    "12 × 8 = 96.",
    "Using the power rule, the derivative of x² is 2x.",
    "The Pacific Ocean is the largest ocean on Earth.",
    "A thesis statement presents the central claim or main argument of a piece of writing."
  ],
  "Mathematics": [
    "Subtract 5 from both sides: 2x = 10. Divide by 2, so x = 5.",
    "15% = 0.15, and 0.15 × 200 = 30.",
    "Area = length × width = 6 × 4 = 24 cm².",
    "3² + 4² = 9 + 16 = 25.",
    "The power rule gives d(xⁿ)/dx = n·xⁿ⁻¹, so the derivative is 3x²."
  ],
  "Physics": [
    "The newton (N) is the SI unit of force.",
    "Distance = speed × time when speed is constant.",
    "Light travels at approximately 3 × 10⁸ metres per second in a vacuum.",
    "An ammeter measures electric current; a voltmeter measures potential difference.",
    "Kinetic energy is the energy an object has because it is moving."
  ],
  "Chemistry": [
    "Sodium's chemical symbol is Na, from its Latin name natrium.",
    "A pH below 7 indicates an acidic solution.",
    "A water molecule contains two hydrogen atoms and one oxygen atom: H₂O.",
    "Many acids react with metals to produce a salt and hydrogen gas.",
    "CO₂ contains one carbon atom and two oxygen atoms, three atoms in total."
  ],
  "Biology": [
    "Chloroplasts contain chlorophyll and are where photosynthesis takes place in plant cells.",
    "DNA stores hereditary instructions used in growth, development and reproduction.",
    "White blood cells are part of the immune system and help defend the body against infection.",
    "The cell is the smallest structural and functional unit of living organisms.",
    "The heart is a muscular organ that pumps blood through the circulatory system."
  ],
  "History": [
    "India became independent from British rule on 15 August 1947.",
    "Babur founded the Mughal Empire in India after the Battle of Panipat in 1526.",
    "The French Revolution began in 1789 and transformed France's political and social order.",
    "Mahatma Gandhi led the Salt March as a nonviolent protest against the British salt tax.",
    "Rome is the capital city of Italy."
  ],
  "English": [
    "Happiness is a noun because it names a feeling or state; quickly is an adverb and bright is an adjective.",
    "Went is the simple past tense of the irregular verb go.",
    "Brief means short in duration or length.",
    "Clever describes the noun student, so it is an adjective.",
    "A question mark is used at the end of a direct question."
  ]
};
let questions = quizSets["Mixed Practice"];
const quizSubject = document.querySelector("#quizSubject");
quizSubject.addEventListener("change", () => {
  questions = quizSets[quizSubject.value] || quizSets["Mixed Practice"];
  startQuiz();
});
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
      const explanation = (quizExplanations[quizSubject.value] || quizExplanations["Mixed Practice"])[questionIndex];
      document.querySelector("#feedback").textContent =
        (correct ? "Correct! " : "Not quite. Correct answer: " + question[1][question[2]] + ". ") +
        "Explanation: " + explanation;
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
