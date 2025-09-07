const quizEl = document.getElementById("quiz");
const resultEl = document.getElementById("result");
const limitInput = document.getElementById("limit");
const startBtn = document.getElementById("startBtn");

let currentQuestions = [];
let selections = {}; // {questionId: selectedIndex}

startBtn.addEventListener("click", async () => {
  selections = {};
  const limit = Math.max(1, Math.min(50, parseInt(limitInput.value || "5", 10)));

  const res = await fetch(`/api/questions?limit=${limit}`);
  const data = await res.json();
  currentQuestions = data.questions || [];

  renderQuiz(currentQuestions);
  resultEl.classList.add("hidden");
  quizEl.classList.remove("hidden");
});
function renderQuiz(questions) {
    if (!questions.length) {
      quizEl.innerHTML = `<div class="q-item">No questions available.</div>`;
      return;
    }
  
    const items = questions.map((q, idx) => {
      const chosen = selections[q.id];
      const options = q.options
        .map((opt, i) => {
          const checked = chosen === i ? "checked" : "";
          const name = `q_${q.id}`;
          return `
            <label class="option">
              <input type="radio" name="${name}" value="${i}" ${checked}/>
              <span>${opt}</span>
            </label>
          `;
        })
        .join("");
  
      return `
        <div class="q-item">
          <div class="q-top">
            <div class="badge">Q${idx + 1}</div>
          </div>
          <div class="q-title">${escapeHtml(q.question)}</div>
          <div class="options" data-qid="${q.id}">
            ${options}
          </div>
        </div>
      `;
    });
  
    // render the quiz content and buttons
    quizEl.innerHTML = `
      ${items.join("")}
      <hr />
      <div style="display:flex; gap:10px; justify-content:flex-end">
        <button class="secondary" id="resetBtn">Reset</button>
        <button id="submitBtn">Submit</button>
      </div>
    `;
  
    // ✅ attach listeners AFTER content is inserted
    quizEl.querySelectorAll(".options").forEach((optGroup) => {
      const qid = optGroup.getAttribute("data-qid");
      optGroup.addEventListener("change", (e) => {
        const selected = parseInt(e.target.value, 10);
        selections[qid] = selected;
      });
    });
  
    const resetBtn = document.getElementById("resetBtn");
    const submitBtn = document.getElementById("submitBtn");
  
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        selections = {};
        renderQuiz(currentQuestions);
      });
    }
  
    if (submitBtn) {
      submitBtn.addEventListener("click", submitQuiz);
    }
  }
  

async function submitQuiz() {
  const answers = currentQuestions.map((q) => ({
    questionId: q.id,
    selectedIndex: typeof selections[q.id] === "number" ? selections[q.id] : -1
  }));

  const res = await fetch("/api/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answers })
  });

  const data = await res.json();
  renderResult(data);
  quizEl.classList.add("hidden");
  resultEl.classList.remove("hidden");
}

function renderResult({ total, correct, scorePercent, breakdown }) {
  const rows = breakdown
    .map((b, idx) => {
      const q = currentQuestions.find((qq) => qq.id === b.questionId);
      const selectedLabel =
        b.selectedIndex >= 0 && q?.options[b.selectedIndex] !== undefined
          ? q.options[b.selectedIndex]
          : "<i class='muted'>No answer</i>";
      const correctLabel =
        q?.options[b.correctIndex] !== undefined ? q.options[b.correctIndex] : "?";

      return `
        <div class="q-item">
          <div class="q-title">Q${idx + 1}: ${escapeHtml(q?.question || "")}</div>
          <div>Selected: ${selectedLabel}</div>
          <div>Correct: ${escapeHtml(correctLabel)}</div>
          <div style="margin-top:6px">
            <span class="badge ${b.correct ? "ok" : "no"}">
              ${b.correct ? "Correct" : "Incorrect"}
            </span>
          </div>
        </div>
      `;
    })
    .join("");

  resultEl.innerHTML = `
    <div class="card">
      <h2>Your Score</h2>
      <p><strong>${correct}</strong> / ${total} (${scorePercent}%)</p>
      <div style="display:flex; gap:10px; margin-top:10px;">
        <button id="tryAgainBtn">Try Again</button>
        <button class="secondary" id="newQuizBtn">New Quiz</button>
      </div>
    </div>
    <hr />
    <div class="result-grid">${rows}</div>
  `;

  document.getElementById("tryAgainBtn").addEventListener("click", () => {
    // Re-show the same questions and keep selections cleared
    selections = {};
    renderQuiz(currentQuestions);
    resultEl.classList.add("hidden");
    quizEl.classList.remove("hidden");
  });

  document.getElementById("newQuizBtn").addEventListener("click", () => {
    startBtn.click();
  });
}

// Basic HTML escaping for safety
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
