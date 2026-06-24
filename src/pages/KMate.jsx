import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import API from "../services/api";

const quickBtns = [
  { label: "📝 Grammar Q1", q: "책을 많이 ( ) 지식을 쌓을 수 있다 — what is the answer?" },
  { label: "📝 Grammar Q2", q: "이 동네로 이사를 ( ) 일 년이 됐다 — explain the answer" },
  { label: "📖 Vocabulary",  q: "What does 가성비 mean?" },
  { label: "ℹ️ TOPIK Info",  q: "What sections are in TOPIK II?" },
  { label: "🇲🇲 Burmese",   q: "TOPIK II ရဲ့ grammar 만큼 ကို မြန်မာလို ရှင်းပြပေး" },
];

function formatText(text) {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\n/g, "<br>");
}

// Auto-detect language by Unicode script
function autoDetectLang(text) {
  const myanmar = (text.match(/[က-႟ꩠ-ꩿ]/g) || []).length;
  const korean  = (text.match(/[가-힣ᄀ-ᇿ㄰-㆏]/g) || []).length;
  if (myanmar > korean && myanmar > 0) return "Burmese";
  if (korean > myanmar && korean > 0)  return "Korean";
  return "English";
}

export default function KMate() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([
    { role: "bot", text: "👋 K.Mate မှ ကြိုဆိုပါတယ်!\nTOPIK II ပြင်ဆင်ရာတွင် ကူညီပေးပါမည်။\nEnglish / 한국어 / မြန်မာ — any language!" }
  ]);
  const [input, setInput]       = useState("");
  const [loading, setLoading]   = useState(false);
  const [lastQuizCheck, setLastQuizCheck] = useState(null); // { questions, answers }
  const bottomRef = useRef();

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  async function sendQuizQuestion() {
    if (loading) return;
    setLoading(true);
    setLastQuizCheck(null); // reset previous quiz context
    setMessages(m => [...m, { role: "user", text: "📝 Give me a TOPIK II quiz question!" }]);
    try {
      const res = await API.post("/kmate/quiz/generate", { topic: "mixed", count: 1 });
      const q = res.data.questions[0];
      const symbols = ["①", "②", "③", "④"];
      const questionText =
        `📝 **TOPIK II Quiz Question**\n\n` +
        `${q.q}\n\n` +
        q.opts.map((opt, i) => `${symbols[i]} ${opt}`).join("\n") +
        `\n\n_Type your answer: 1, 2, 3, or 4_`;
      setMessages(m => [...m, { role: "bot", text: questionText, quizData: q }]);
    } catch {
      setMessages(m => [...m, { role: "bot", text: "❌ Failed to generate question. Is the server running?" }]);
    }
    setLoading(false);
  }

  async function send(q) {
    const text = (q || input).trim();
    if (!text || loading) return;
    setInput("");

    // 1. Check if last bot message was a quiz question → user answered 1/2/3/4
    const lastBotMsg = [...messages].reverse().find(m => m.role === "bot" && m.quizData);
    if (lastBotMsg && ["1","2","3","4"].includes(text)) {
      const userAnswer = parseInt(text);
      // detect language from recent user chat history
      const recentUserMsgs = [...messages].reverse().filter(m => m.role === "user").slice(0, 5);
      const historyText = recentUserMsgs.map(m => m.text).join(" ");
      const lang = autoDetectLang(historyText) || "English";
      setMessages(m => [...m, { role: "user", text: `My answer: ${text}` }]);
      setLoading(true);
      try {
        const res = await API.post("/kmate/quiz/check", {
          questions: [lastBotMsg.quizData],
          answers: [userAnswer],
          language: lang
        });
        const r = res.data.results[0];
        const symbols = ["①","②","③","④"];
        const correct = r.is_correct;
        const resultText =
          (correct ? "✅ **Correct!**" : "❌ **Wrong!**") + "\n\n" +
          `Correct answer: **${symbols[r.correct_answer-1]} ${r.options[r.correct_answer-1]}**\n\n` +
          res.data.explanation;
        // Save quiz check context for re-explain
        setLastQuizCheck({ questions: [lastBotMsg.quizData], answers: [userAnswer] });
        setMessages(m => [...m, { role: "bot", text: resultText }]);
      } catch {
        setMessages(m => [...m, { role: "bot", text: "❌ Error checking answer." }]);
      }
      setLoading(false);
      return;
    }

    // 2. Re-explain quiz result in the language the user typed
    if (lastQuizCheck) {
      const lang = autoDetectLang(text);
      setMessages(m => [...m, { role: "user", text }]);
      setLoading(true);
      try {
        const res = await API.post("/kmate/quiz/check", {
          questions: lastQuizCheck.questions,
          answers: lastQuizCheck.answers,
          language: lang
        });
        const r = res.data.results[0];
        const symbols = ["①","②","③","④"];
        const correct = r.is_correct;
        const resultText =
          (correct ? "✅ **Correct!**" : "❌ **Wrong!**") + "\n\n" +
          `Correct answer: **${symbols[r.correct_answer-1]} ${r.options[r.correct_answer-1]}**\n\n` +
          res.data.explanation;
        setMessages(m => [...m, { role: "bot", text: resultText }]);
      } catch {
        setMessages(m => [...m, { role: "bot", text: "❌ Error re-explaining answer." }]);
      }
      setLoading(false);
      return;
    }

    // 3. Regular chat → /kmate/ask (language auto-detected by backend prompt)
    setMessages(m => [...m, { role: "user", text }]);
    setLoading(true);
    try {
      const res = await API.post("/kmate/ask", { question: text });
      setMessages(m => [...m, { role: "bot", text: res.data.answer || "No answer" }]);
    } catch {
      setMessages(m => [...m, { role: "bot", text: "❌ Connection error. Is the server running?" }]);
    }
    setLoading(false);
  }

  return (
    <div style={s.layout}>
      <Sidebar />
      <main style={s.main}>
        <div style={s.header}>
          <div>
            <h2 style={s.title}>🤖 K_MATE</h2>
            <p style={s.sub}>TOPIK II AI Tutor — Ask anything in any language</p>
          </div>
          <button style={s.quizToggleBtn} onClick={() => navigate("/exam")}>
            📝 Exam Mode
          </button>
        </div>

        <>
            {/* Chat */}
            <div style={s.chatBox}>
              {messages.map((m, i) => (
                <div key={i} style={{ ...s.msgRow, justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}>
                  {m.role === "bot" && <div style={s.botAvatar}>🤖</div>}
                  <div style={{ ...s.bubble, ...(m.role === "user" ? s.userBubble : s.botBubble) }}
                    dangerouslySetInnerHTML={{ __html: formatText(m.text) }} />
                  {m.role === "user" && <div style={s.userAvatar}>👤</div>}
                </div>
              ))}
              {loading && (
                <div style={{ ...s.msgRow, justifyContent: "flex-start" }}>
                  <div style={s.botAvatar}>🤖</div>
                  <div style={{ ...s.bubble, ...s.botBubble, color: "#9ca3af", fontStyle: "italic" }}>
                    K.Mate is thinking...
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Quiz Button */}
            <div style={s.quickRow}>
              <button style={s.quizQuickBtn} onClick={sendQuizQuestion} disabled={loading}>
                📝 Quiz Question
              </button>
            </div>

            {/* Input */}
            <div style={s.inputRow}>
              <textarea
                style={s.textarea}
                placeholder="Ask K.Mate anything about TOPIK..."
                value={input}
                rows={1}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              />
              <button style={{ ...s.sendBtn, opacity: loading ? 0.5 : 1 }} onClick={() => send()} disabled={loading}>➤</button>
            </div>
          </>
      </main>
    </div>
  );
}

// ── Quiz Mode ──────────────────────────────────────────────
function QuizMode() {
  const [step, setStep]       = useState("settings"); // settings | loading | questions | results
  const [topic, setTopic]     = useState("grammar");
  const [count, setCount]     = useState(5);
  const [lang, setLang]       = useState("English");
  const [questions, setQs]    = useState([]);
  const [answers, setAnswers] = useState([]);
  const [current, setCurrent] = useState(0);
  const [result, setResult]   = useState(null);

  async function startQuiz() {
    setStep("loading");
    try {
      const res = await API.post("/kmate/quiz/generate", { topic, count });
      setQs(res.data.questions);
      setAnswers(new Array(res.data.questions.length).fill(0));
      setCurrent(0);
      setStep("questions");
    } catch { setStep("settings"); alert("Quiz generation failed. Is the server running?"); }
  }

  async function submitQuiz() {
    setStep("loading");
    try {
      const res = await API.post("/kmate/quiz/check", { questions, answers, language: lang });
      setResult(res.data);
      setStep("results");
    } catch { setStep("questions"); alert("Check failed."); }
  }

  const symbols = ["①","②","③","④"];
  const q = questions[current];

  if (step === "loading") return (
    <div style={s.quizCenter}><div style={s.spinner}>⏳</div><p>Processing...</p></div>
  );

  if (step === "settings") return (
    <div style={s.quizCard}>
      <h3 style={s.quizTitle}>📋 TOPIK II Practice Quiz</h3>
      <label style={s.qLabel}>Choose Topic</label>
      <div style={s.optRow}>
        {["grammar","vocabulary","mixed"].map(t => (
          <button key={t} style={{ ...s.optBtn, ...(topic===t ? s.optActive : {}) }} onClick={() => setTopic(t)}>
            {t === "grammar" ? "📝 Grammar" : t === "vocabulary" ? "📖 Vocabulary" : "🎯 Mixed"}
          </button>
        ))}
      </div>
      <label style={s.qLabel}>Number of Questions</label>
      <div style={s.optRow}>
        {[5,10].map(n => (
          <button key={n} style={{ ...s.optBtn, ...(count===n ? s.optActive : {}) }} onClick={() => setCount(n)}>
            {n} Questions
          </button>
        ))}
      </div>
      <label style={s.qLabel}>Explanation Language</label>
      <div style={s.optRow}>
        {["English","Korean","Burmese"].map(l => (
          <button key={l} style={{ ...s.optBtn, ...(lang===l ? s.optActive : {}) }} onClick={() => setLang(l)}>
            {l === "English" ? "🇬🇧 English" : l === "Korean" ? "🇰🇷 Korean" : "🇲🇲 Burmese"}
          </button>
        ))}
      </div>
      <button style={s.startBtn} onClick={startQuiz}>🚀 Start Quiz</button>
    </div>
  );

  if (step === "questions" && q) return (
    <div style={s.quizCard}>
      <div style={s.qProgress}>Question {current+1} / {questions.length}</div>
      <div style={s.qProgressBar}><div style={{ ...s.qProgressFill, width: `${((current+1)/questions.length)*100}%` }} /></div>
      <div style={s.qText}>{q.q}</div>
      <div style={s.optionsCol}>
        {q.opts.map((opt, i) => (
          <button key={i}
            style={{ ...s.choiceBtn, ...(answers[current] === i+1 ? s.choiceActive : {}) }}
            onClick={() => { const a = [...answers]; a[current] = i+1; setAnswers(a); }}
          >{symbols[i]} {opt}</button>
        ))}
      </div>
      <div style={s.qNav}>
        {current > 0 && <button style={s.navBtn} onClick={() => setCurrent(c => c-1)}>← Back</button>}
        {current < questions.length-1
          ? <button style={{ ...s.navBtn, ...s.navBtnPrimary }} disabled={!answers[current]} onClick={() => setCurrent(c => c+1)}>Next →</button>
          : <button style={{ ...s.navBtn, ...s.navBtnGreen }} disabled={!answers[current]} onClick={submitQuiz}>✅ Submit Quiz</button>
        }
      </div>
    </div>
  );

  if (step === "results" && result) {
    const pct = Math.round((result.score / result.total) * 100);
    const emoji = pct >= 80 ? "🎉" : pct >= 60 ? "👍" : "💪";
    return (
      <div style={s.quizCard}>
        <div style={s.scoreCard}>
          <div style={s.scoreNum}>{result.score} / {result.total}</div>
          <div style={s.scoreLabel}>{pct}% {emoji}</div>
        </div>
        <div style={s.explanation} dangerouslySetInnerHTML={{ __html: formatText(result.explanation) }} />
        <div style={s.qNav}>
          <button style={{ ...s.navBtn, ...s.navBtnPrimary }} onClick={() => { setStep("settings"); setResult(null); }}>🔄 Try Again</button>
        </div>
      </div>
    );
  }
  return null;
}

const s = {
  layout: { display: "flex", minHeight: "100vh", background: "#f5f5f5" },
  main: { marginLeft: "240px", flex: 1, display: "flex", flexDirection: "column", height: "100vh", padding: "24px 32px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" },
  title: { fontSize: "22px", fontWeight: 700, color: "#1a1a2e" },
  sub: { fontSize: "13px", color: "#6b7280" },
  quizToggleBtn: {
    background: "#3B37CC", color: "#fff", padding: "10px 20px",
    borderRadius: "10px", fontSize: "14px", fontWeight: 600, border: "none",
  },
  chatBox: {
    flex: 1, overflowY: "auto", background: "#fff", borderRadius: "16px",
    padding: "20px", marginBottom: "12px", border: "1px solid #e5e7eb",
    display: "flex", flexDirection: "column", gap: "16px",
  },
  msgRow: { display: "flex", gap: "10px", alignItems: "flex-end" },
  botAvatar: { fontSize: "24px", flexShrink: 0 },
  userAvatar: { fontSize: "24px", flexShrink: 0 },
  bubble: { maxWidth: "75%", padding: "12px 16px", borderRadius: "16px", fontSize: "14px", lineHeight: 1.7 },
  userBubble: { background: "#3B37CC", color: "#fff", borderBottomRightRadius: "4px" },
  botBubble: { background: "#f5f5f5", color: "#1a1a2e", border: "1px solid #e5e7eb", borderBottomLeftRadius: "4px" },
  quickRow: { display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "12px" },
  quickBtn: {
    background: "#fff", border: "1.5px solid #e5e7eb", color: "#3B37CC",
    padding: "6px 12px", borderRadius: "20px", fontSize: "12px", fontWeight: 500,
  },
  quizQuickBtn: {
    background: "#3B37CC", color: "#fff",
    border: "none", padding: "8px 20px",
    borderRadius: "20px", fontSize: "13px",
    fontWeight: 600, cursor: "pointer",
  },
  inputRow: { display: "flex", gap: "10px", background: "#fff", padding: "12px", borderRadius: "14px", border: "1px solid #e5e7eb" },
  textarea: {
    flex: 1, border: "none", resize: "none", fontSize: "14px",
    color: "#1a1a2e", background: "transparent", outline: "none",
  },
  sendBtn: {
    background: "#3B37CC", color: "#fff", border: "none",
    width: "40px", height: "40px", borderRadius: "10px", fontSize: "18px",
  },
  // Quiz styles
  quizCenter: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "12px" },
  spinner: { fontSize: "40px" },
  quizCard: { background: "#fff", borderRadius: "16px", padding: "28px", border: "1px solid #e5e7eb", flex: 1, overflowY: "auto" },
  quizTitle: { fontSize: "20px", fontWeight: 700, marginBottom: "20px", color: "#1a1a2e" },
  qLabel: { display: "block", fontSize: "13px", fontWeight: 600, color: "#374151", marginBottom: "8px" },
  optRow: { display: "flex", gap: "10px", marginBottom: "20px", flexWrap: "wrap" },
  optBtn: {
    flex: 1, padding: "10px 16px", border: "2px solid #e5e7eb",
    borderRadius: "10px", fontSize: "14px", fontWeight: 500,
    background: "transparent", color: "#6b7280", minWidth: "100px",
  },
  optActive: { borderColor: "#3B37CC", background: "#ede9fe", color: "#3B37CC", fontWeight: 700 },
  startBtn: {
    width: "100%", padding: "14px", background: "#3B37CC", color: "#fff",
    borderRadius: "12px", fontSize: "16px", fontWeight: 700, border: "none", marginTop: "8px",
  },
  qProgress: { fontSize: "13px", color: "#6b7280", marginBottom: "8px" },
  qProgressBar: { height: "4px", background: "#e5e7eb", borderRadius: "4px", marginBottom: "20px" },
  qProgressFill: { height: "100%", background: "#3B37CC", borderRadius: "4px", transition: "width 0.3s" },
  qText: { fontSize: "17px", fontWeight: 600, color: "#1a1a2e", padding: "16px", background: "#f5f5f5", borderRadius: "10px", marginBottom: "20px", lineHeight: 1.7, borderLeft: "4px solid #3B37CC" },
  optionsCol: { display: "flex", flexDirection: "column", gap: "10px", marginBottom: "20px" },
  choiceBtn: {
    padding: "13px 16px", border: "2px solid #e5e7eb", borderRadius: "10px",
    fontSize: "15px", background: "#fff", color: "#1a1a2e", textAlign: "left",
  },
  choiceActive: { borderColor: "#3B37CC", background: "#ede9fe", color: "#3B37CC", fontWeight: 600 },
  qNav: { display: "flex", gap: "10px", justifyContent: "flex-end" },
  navBtn: { padding: "10px 24px", border: "1.5px solid #e5e7eb", borderRadius: "10px", fontSize: "14px", fontWeight: 600, background: "#fff", color: "#6b7280" },
  navBtnPrimary: { background: "#3B37CC", color: "#fff", border: "none" },
  navBtnGreen: { background: "#10b981", color: "#fff", border: "none" },
  scoreCard: { textAlign: "center", padding: "24px", background: "#f5f5f5", borderRadius: "12px", marginBottom: "20px" },
  scoreNum: { fontSize: "48px", fontWeight: 800, color: "#3B37CC" },
  scoreLabel: { fontSize: "18px", color: "#6b7280", marginTop: "4px" },
  explanation: { fontSize: "14px", lineHeight: 1.9, color: "#374151", marginBottom: "20px" },
};
