const pages = [...document.querySelectorAll(".page")];
function show(id) {
  pages.forEach(page => page.classList.toggle("active", page.id === id));
}
document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => show(button.dataset.page));
});
document.querySelector("#year").textContent = new Date().getFullYear();

function localDayKey(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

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

const extraQuizSets = {"Mixed Practice":{"Medium":[["Which fraction is equal to 0.75?",["1/2","3/4","2/5"],1],["Which planet has the most prominent ring system?",["Mars","Saturn","Venus"],1],["What is the chemical formula for table salt?",["NaCl","HCl","KCl"],0],["Which part of a plant transports water upward?",["Phloem","Xylem","Stomata"],1],["What is the main purpose of a conclusion paragraph?",["Introduce a new topic","Wrap up the main ideas","List page numbers"],1]],"Hard":[["If 3x − 7 = 11, what is x?",["4","6","8"],1],["A car travels 150 km in 3 hours. Its average speed is…",["30 km/h","50 km/h","75 km/h"],1],["Which particle has a negative electric charge?",["Proton","Neutron","Electron"],2],["Which blood vessel carries blood away from the heart?",["Vein","Artery","Capillary"],1],["Which sentence uses a semicolon correctly?",["I was tired; I went to bed.","I; was tired I went to bed.","I was; tired, I went to bed."],0]]},"Mathematics":{"Medium":[["Solve: 5x = 45.",["x = 8","x = 9","x = 10"],1],["What is the perimeter of a square with side 7 cm?",["14 cm","28 cm","49 cm"],1],["Simplify: 2(3 + 4).",["14","10","24"],0],["What is the mean of 4, 6 and 8?",["6","7","8"],0],["What is 3/5 expressed as a percentage?",["30%","50%","60%"],2]],"Hard":[["Solve: 3(x − 2) = 21.",["x = 5","x = 9","x = 11"],1],["What is the gradient between (1, 2) and (3, 8)?",["2","3","6"],1],["Factorise x² − 9.",["(x − 3)(x + 3)","(x − 9)(x + 1)","(x − 3)²"],0],["A circle has radius 7 cm. Its area is…",["14π cm²","49π cm²","7π cm²"],1],["If 2ⁿ = 32, what is n?",["4","5","6"],1]]},"Physics":{"Medium":[["What is the SI unit of power?",["Watt","Joule","Newton"],0],["A 2 kg object accelerates at 3 m/s². What force acts on it?",["5 N","6 N","9 N"],1],["Which wave can travel through a vacuum?",["Sound","Water","Light"],2],["What happens to current if resistance increases at constant voltage?",["It increases","It decreases","It stays the same"],1],["Which mirror is commonly used as a rear-view mirror?",["Plane","Convex","Concave"],1]],"Hard":[["A 12 V battery is connected to a 4 Ω resistor. Current is…",["2 A","3 A","4 A"],1],["What is the kinetic energy of a 2 kg object moving at 3 m/s?",["6 J","9 J","18 J"],1],["An object has mass 200 g and volume 50 cm³. Its density is…",["2 g/cm³","4 g/cm³","5 g/cm³"],1],["Which principle explains hydraulic lifts?",["Pascal's principle","Newton's first law","Archimedes' principle"],0],["A 60 W lamp runs for 2 hours. Energy used is…",["30 Wh","120 Wh","180 Wh"],1]]},"Chemistry":{"Medium":[["How many moles are in 18 g of water? (Molar mass = 18 g/mol)",["0.5 mol","1 mol","2 mol"],1],["Which type of bond forms by sharing electron pairs?",["Ionic","Covalent","Metallic"],1],["What is the pH of a neutral solution at 25°C?",["0","7","14"],1],["Which gas turns limewater milky?",["Oxygen","Carbon dioxide","Hydrogen"],1],["Which element has atomic number 8?",["Nitrogen","Oxygen","Carbon"],1]],"Hard":[["What is the oxidation state of sulfur in H₂SO₄?",["+4","+6","+2"],1],["How many particles are in one mole?",["6.022 × 10²³","3.00 × 10⁸","9.81"],0],["Which reagent detects starch?",["Iodine solution","Benedict's solution","Litmus"],0],["What is the product at the cathode during electrolysis of molten NaCl?",["Chlorine","Sodium","Oxygen"],1],["Which change is an example of an exothermic process?",["Melting ice","Evaporation","Combustion"],2]]},"Biology":{"Medium":[["Which molecule carries amino acids to the ribosome?",["mRNA","tRNA","DNA"],1],["Where does aerobic respiration mainly occur in eukaryotic cells?",["Nucleus","Mitochondria","Ribosome"],1],["Which blood component helps clotting?",["Platelets","Red cells","Plasma only"],0],["What is the role of stomata in leaves?",["Absorb minerals","Allow gas exchange","Make seeds"],1],["Which type of cell division produces two genetically similar daughter cells?",["Meiosis","Mitosis","Fertilisation"],1]],"Hard":[["In a monohybrid cross Aa × Aa, what fraction is expected to be aa?",["1/2","1/4","3/4"],1],["Which enzyme begins starch digestion in the mouth?",["Pepsin","Amylase","Lipase"],1],["Which process moves water across a selectively permeable membrane?",["Diffusion of solute","Osmosis","Active transport"],1],["What is the main function of the nephron?",["Pump blood","Filter blood and form urine","Produce bile"],1],["Which ecological pyramid is always upright?",["Pyramid of numbers","Pyramid of biomass","Pyramid of energy"],2]]},"History":{"Medium":[["Which movement began in 1942 demanding an end to British rule in India?",["Non-Cooperation","Quit India","Swadeshi"],1],["Who wrote the book 'The Discovery of India'?",["Jawaharlal Nehru","B. R. Ambedkar","Rabindranath Tagore"],0],["The Renaissance began in which region?",["Northern Europe","Italy","South America"],1],["Which ancient civilisation developed along the Nile River?",["Mesopotamian","Egyptian","Indus Valley"],1],["Who was the first President of independent India?",["S. Radhakrishnan","Rajendra Prasad","Zakir Husain"],1]],"Hard":[["Which pact was signed by Gandhi and Lord Irwin in 1931?",["Poona Pact","Gandhi-Irwin Pact","Lucknow Pact"],1],["The Permanent Settlement in Bengal was introduced by…",["Lord Cornwallis","Lord Wellesley","Warren Hastings"],0],["Which event is commonly associated with the start of World War I?",["Invasion of Poland","Assassination of Archduke Franz Ferdinand","Fall of Berlin"],1],["The Harappan civilisation is also known as the…",["Vedic civilisation","Indus Valley civilisation","Gupta civilisation"],1],["Which constitutional feature means powers are divided between central and state governments?",["Federalism","Monarchy","Judicial review"],0]]},"English":{"Medium":[["Choose the correct passive form: 'The chef cooked the meal.'",["The meal cooked the chef.","The meal was cooked by the chef.","The meal is cooking by the chef."],1],["Which figure of speech compares two things using 'like' or 'as'?",["Metaphor","Simile","Irony"],1],["Choose the correct subject-verb agreement.",["The list of items are long.","The list of items is long.","The list of items were long."],1],["What is the meaning of 'reluctant'?",["Unwilling","Excited","Certain"],0],["Which clause can stand alone as a complete sentence?",["Dependent clause","Independent clause","Relative clause only"],1]],"Hard":[["Choose the correctly punctuated sentence.",["Its raining, bring your coat.","It's raining; bring your coat.","Its' raining bring, your coat."],1],["Which word is an example of an adverb of manner?",["Carefully","Tomorrow","Outside"],0],["Identify the literary device: 'The wind whispered through the trees.'",["Personification","Hyperbole","Alliteration"],0],["Choose the correct reported speech: He said, 'I am tired.'",["He said that he is tired.","He said that he was tired.","He said that I was tired."],1],["Which sentence contains a restrictive relative clause?",["My brother, who lives in Delhi, is visiting.","Students who revise regularly often feel confident.","The book, which is old, is valuable."],1]]}};
const extraQuizExplanations = {"Mixed Practice":{"Medium":["0.75 = 75/100 = 3/4.","Saturn is famous for its extensive rings made mostly of ice and rock.","Sodium chloride is made from sodium and chloride ions: NaCl.","Xylem tissue carries water and dissolved minerals from roots to the rest of the plant.","A conclusion brings the main argument or ideas together and gives the writing a clear ending."],"Hard":["Add 7 to get 3x = 18, then divide by 3: x = 6.","Average speed = distance ÷ time = 150 ÷ 3 = 50 km/h.","Electrons carry negative charge; protons are positive and neutrons are neutral.","Arteries carry blood away from the heart; veins return it.","A semicolon can join two closely related independent clauses."]},"Mathematics":{"Medium":["Divide both sides by 5: x = 45 ÷ 5 = 9.","Perimeter of a square = 4 × side = 4 × 7 = 28 cm.","Evaluate the brackets first: 3 + 4 = 7; then 2 × 7 = 14.","Mean = (4 + 6 + 8) ÷ 3 = 18 ÷ 3 = 6.","3 ÷ 5 = 0.6, and 0.6 × 100 = 60%."],"Hard":["Divide by 3: x − 2 = 7. Add 2, so x = 9. Correct option is x = 9.","Gradient = (8 − 2) ÷ (3 − 1) = 6 ÷ 2 = 3.","This is a difference of squares: a² − b² = (a − b)(a + b).","Area = πr² = π × 7² = 49π cm².","Since 2 × 2 × 2 × 2 × 2 = 32, n = 5."]},"Physics":{"Medium":["Power is the rate of energy transfer and is measured in watts (W).","Newton's second law: F = ma = 2 × 3 = 6 N.","Light is an electromagnetic wave and does not need a material medium.","Ohm's law I = V/R: with fixed voltage, greater resistance means less current.","A convex mirror gives a wider field of view and forms an upright, diminished image."],"Hard":["Ohm's law: I = V/R = 12/4 = 3 A.","Kinetic energy = ½mv² = ½ × 2 × 3² = 9 J.","Density = mass ÷ volume = 200 ÷ 50 = 4 g/cm³.","Pascal's principle says pressure applied to an enclosed fluid is transmitted throughout the fluid.","Energy = power × time = 60 W × 2 h = 120 Wh."]},"Chemistry":{"Medium":["Moles = mass ÷ molar mass = 18 ÷ 18 = 1 mol.","Covalent bonds form when atoms share pairs of electrons.","At 25°C, a neutral aqueous solution has pH 7.","Carbon dioxide reacts with limewater to form insoluble calcium carbonate, making it cloudy.","Atomic number 8 means the atom has 8 protons; that element is oxygen."],"Hard":["Hydrogen totals +2 and oxygen totals −8; sulfur must be +6 for a neutral molecule.","Avogadro's constant is approximately 6.022 × 10²³ entities per mole.","Iodine solution turns blue-black in the presence of starch.","Na⁺ ions gain electrons at the cathode to form sodium metal.","Combustion releases energy to the surroundings, usually as heat and light."]},"Biology":{"Medium":["Transfer RNA (tRNA) brings specific amino acids to the ribosome during protein synthesis.","Mitochondria are the main site of aerobic respiration and ATP production.","Platelets gather at damaged vessels and help form a clot.","Stomata are pores that regulate gas exchange and water vapour loss.","Mitosis produces two daughter cells with the same chromosome number as the parent cell."],"Hard":["The possible genotypes are AA, Aa, Aa and aa, so one of four is aa.","Salivary amylase starts breaking starch into smaller carbohydrates.","Osmosis is the net movement of water across a selectively permeable membrane.","Nephrons filter blood, reabsorb useful substances and help form urine.","Energy decreases at each trophic level, so the energy pyramid is always upright."]},"History":{"Medium":["The Quit India Movement was launched in August 1942 calling for an end to British rule.","Jawaharlal Nehru wrote The Discovery of India while imprisoned during the 1940s.","The Renaissance began in Italian city-states before spreading across Europe.","Ancient Egyptian civilisation developed along the fertile Nile River valley.","Dr. Rajendra Prasad became India's first President in 1950."],"Hard":["The Gandhi-Irwin Pact of 1931 led to the suspension of the Civil Disobedience Movement and Gandhi's participation in the Round Table Conference.","Lord Cornwallis introduced the Permanent Settlement in 1793.","The assassination of Archduke Franz Ferdinand in 1914 triggered the July Crisis and the outbreak of war.","It is called the Indus Valley civilisation because major sites were found across the Indus region.","Federalism divides governmental powers between different levels, such as the Union and states."]},"English":{"Medium":["In the simple past passive, use was/were + past participle: was cooked.","A simile makes an explicit comparison using words such as like or as.","The subject is singular 'list', so it takes the singular verb 'is'.","Reluctant means hesitant or unwilling to do something.","An independent clause expresses a complete thought and can stand as a sentence."],"Hard":["It's means 'it is'; the semicolon correctly joins two related independent clauses.","Carefully describes how an action is performed, so it is an adverb of manner.","The wind is given the human action of whispering; this is personification.","In reported speech, present 'am' commonly backshifts to past 'was' after a past reporting verb.","The clause 'who revise regularly' identifies which students are meant, so it is restrictive."]}};

const quizSubject = document.querySelector("#quizSubject");
const quizDifficulty = document.querySelector("#quizDifficulty");
function selectedQuizSet() {
  const subject = quizSubject.value;
  const difficulty = quizDifficulty.value;
  if (difficulty === "Easy") return quizSets[subject] || quizSets["Mixed Practice"];
  return (extraQuizSets[subject] && extraQuizSets[subject][difficulty]) || extraQuizSets["Mixed Practice"][difficulty];
}
function selectedQuizExplanations() {
  const subject = quizSubject.value;
  const difficulty = quizDifficulty.value;
  if (difficulty === "Easy") return quizExplanations[subject] || quizExplanations["Mixed Practice"];
  return (extraQuizExplanations[subject] && extraQuizExplanations[subject][difficulty]) || extraQuizExplanations["Mixed Practice"][difficulty];
}
let questions = selectedQuizSet();
quizSubject.addEventListener("change", () => {
  questions = selectedQuizSet();
  startQuiz();
});
quizDifficulty.addEventListener("change", () => {
  questions = selectedQuizSet();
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
      const explanation = selectedQuizExplanations()[questionIndex];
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

  const subjectStats = {};
  history.forEach(item => {
    const subject = item.subject || "Mixed Practice";
    if (!subjectStats[subject]) subjectStats[subject] = { attempts: 0, correct: 0 };
    subjectStats[subject].attempts++;
    subjectStats[subject].correct += item.score;
  });
  const rows = Object.entries(subjectStats).sort((a, b) =>
    (a[1].correct / a[1].attempts) - (b[1].correct / b[1].attempts));
  const weak = document.querySelector("#weakSubjects");
  weak.replaceChildren();
  if (!rows.length) {
    weak.textContent = "Complete a quiz to see which subjects need more practice.";
  } else {
    rows.slice(0, 3).forEach(([subject, stats]) => {
      const p = document.createElement("p");
      p.textContent = subject + ": " + Math.round(stats.correct / (stats.attempts * 5) * 100) + "% average (" + stats.attempts + " quiz" + (stats.attempts === 1 ? "" : "zes") + ")";
      weak.appendChild(p);
    });
  }
  const recommendation = document.querySelector("#recommendation");
  recommendation.textContent = rows.length
    ? "Next, practise " + rows[0][0] + " at " + (rows[0][1].correct / rows[0][1].attempts < 3 ? "Easy" : "Medium") + " level, then try again."
    : "Start with an Easy quiz in any subject. Your results will guide your next step.";

  const days = new Set(history.map(item => item.day || item.dateKey).filter(Boolean));
  let streak = 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  const today = localDayKey(cursor);
  const yesterdayDate = new Date(cursor);
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = localDayKey(yesterdayDate);
  if (!days.has(today) && !days.has(yesterday)) streak = 0;
  else {
    if (!days.has(today)) cursor.setDate(cursor.getDate() - 1);
    while (days.has(localDayKey(cursor))) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
  }
  document.querySelector("#streak").textContent = streak + (streak === 1 ? " day" : " days");
  const historyList = document.querySelector("#quizHistory");
  historyList.replaceChildren();
  history.slice().reverse().slice(0, 10).forEach(item => {
    const p = document.createElement("p");
    p.textContent = (item.day || item.date || "Past attempt") + " · " +
      (item.subject || "Mixed Practice") + " · " + (item.difficulty || "Easy") +
      " · " + item.score + "/5";
    historyList.appendChild(p);
  });
  if (!history.length) historyList.textContent = "Your completed quizzes will appear here.";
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
  history.push({ score, date: new Date().toLocaleDateString(), day: localDayKey(), subject: quizSubject.value, difficulty: quizDifficulty.value });
  if (history.length > 200) history.splice(0, history.length - 200);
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
  if (!window.confirm("Reset all saved quiz scores and history on this device? Your study plan will stay saved.")) return;
  try {
    localStorage.removeItem("sm-progress");
  } catch {
    document.querySelector("#feedback").textContent = "This browser did not allow progress to be reset.";
  }
  updateProgress();
});

const planForm = document.querySelector("#planForm");
const planInput = document.querySelector("#planInput");
const planList = document.querySelector("#planList");
const planCount = document.querySelector("#planCount");
function readPlan() {
  try {
    const value = JSON.parse(localStorage.getItem("sm-study-plan") || "[]");
    return Array.isArray(value) ? value.filter(item => item && typeof item.text === "string") : [];
  } catch { return []; }
}
function savePlan(items) {
  try { localStorage.setItem("sm-study-plan", JSON.stringify(items)); return true; }
  catch { return false; }
}
function renderPlan() {
  const items = readPlan();
  planList.replaceChildren();
  planCount.textContent = items.filter(item => item.done).length + " / " + items.length + " completed";
  if (!items.length) {
    const empty = document.createElement("p");
    empty.textContent = "Add a topic you want to study today.";
    planList.appendChild(empty);
    return;
  }
  items.forEach((item, index) => {
    const row = document.createElement("div");
    row.className = "plan-item";
    const label = document.createElement("label");
    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = Boolean(item.done);
    check.addEventListener("change", () => {
      const latest = readPlan();
      if (!latest[index]) return;
      latest[index].done = check.checked;
      if (!savePlan(latest)) {
        renderPlan();
        planCount.textContent = "Could not save this change in your browser. Check available storage and try again.";
        return;
      }
      renderPlan();
    });
    const text = document.createElement("span");
    text.textContent = item.text;
    if (item.done) text.className = "plan-done";
    label.append(check, text);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", "Remove " + item.text);
    remove.addEventListener("click", () => {
      const latest = readPlan();
      latest.splice(index, 1);
      if (!savePlan(latest)) {
        planCount.textContent = "Could not save this change in your browser. Check available storage and try again.";
        return;
      }
      renderPlan();
    });
    row.append(label, remove);
    planList.appendChild(row);
  });
}
planForm.addEventListener("submit", event => {
  event.preventDefault();
  const text = planInput.value.trim();
  if (!text) return;
  const items = readPlan();
  if (items.length >= 20) {
    planCount.textContent = "Please finish or remove a task before adding more (maximum 20).";
    return;
  }
  items.push({ text: text.slice(0, 100), done: false });
  if (savePlan(items)) {
    planInput.value = "";
    renderPlan();
  } else {
    planCount.textContent = "Could not save your plan in this browser.";
  }
});
renderPlan();

updateProgress();
startQuiz();
