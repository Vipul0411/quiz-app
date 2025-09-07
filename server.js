const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;

// Load questions once at startup (no DB)
const QUESTIONS_PATH = path.join(__dirname, "data", "questions.json");
let QUESTIONS = JSON.parse(fs.readFileSync(QUESTIONS_PATH, "utf8"));

// Basic middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Utility: shuffle and pick N
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

// Fetch questions (without answers)
app.get("/api/questions", (req, res) => {
  const limit = Math.min(parseInt(req.query.limit || "10", 10), QUESTIONS.length);
  const randomized = shuffle(QUESTIONS).slice(0, limit);

  // Strip the correctAnswerIndex before sending to client
  const sanitized = randomized.map(({ id, question, options }) => ({
    id,
    question,
    options
  }));
  res.json({ questions: sanitized });
});

// Submit answers: [{ questionId, selectedIndex }]
app.post("/api/submit", (req, res) => {
  const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];

  let correct = 0;
  const breakdown = answers.map((ans) => {
    const q = QUESTIONS.find((qq) => qq.id === ans.questionId);
    if (!q) {
      return {
        questionId: ans.questionId,
        correct: false,
        correctIndex: null,
        selectedIndex: ans.selectedIndex,
        message: "Question not found"
      };
    }
    const isCorrect = Number(ans.selectedIndex) === Number(q.correctAnswerIndex);
    if (isCorrect) correct++;
    return {
      questionId: q.id,
      correct: isCorrect,
      correctIndex: q.correctAnswerIndex,
      selectedIndex: ans.selectedIndex
    };
  });

  res.json({
    total: answers.length,
    correct,
    scorePercent: answers.length ? Math.round((correct / answers.length) * 100) : 0,
    breakdown
  });
});

// (Optional) reload questions from disk at runtime (dev helper)
app.post("/api/_reload", (req, res) => {
  try {
    QUESTIONS = JSON.parse(fs.readFileSync(QUESTIONS_PATH, "utf8"));
    res.json({ reloaded: true, count: QUESTIONS.length });
  } catch (e) {
    res.status(500).json({ error: "Failed to reload questions", details: e.message });
  }
});

// Fallback to index.html for any unknown route under /
app.get(/.*/, (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
  });
  
 

app.listen(PORT, () => {
  console.log(`Quiz app listening on http://localhost:${PORT}`);
});
