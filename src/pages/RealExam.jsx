import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import API from "../services/api";

const symbols = ["①", "②", "③", "④"];
const EXAM_NO = 102;
const SECTION_ORDER = ["listening", "reading", "writing"];
const SECTION_META = {
  listening: { icon: "🎧", label: "Listening" },
  reading:   { icon: "📖", label: "Reading" },
  writing:   { icon: "✍️", label: "Writing" },
};
const SECTION_TIME = 3600;

function formatText(text) {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/\n/g, "<br>");
}
function formatTime(s) {
  const m = Math.floor(s / 60).toString().padStart(2, "0");
  const sec = (s % 60).toString().padStart(2, "0");
  return `${m}:${sec}`;
}

export default function RealExam() {
  const navigate = useNavigate();
  const [phase, setPhase]       = useState("setup");
  const [included, setIncluded] = useState({ listening: true, reading: true, writing: true });
  const [lang, setLang]         = useState("English");

  const [sectionOrder, setSectionOrder] = useState([]);
  const [sectionData, setSectionData]   = useState({});
  const [sectionResults, setSectionResults] = useState({});

  const [activeIdx, setActiveIdx] = useState(0);
  const [current, setCurrent]     = useState(0);
  const [answers, setAnswers]     = useState([]);       // MCQ answers (listening/reading)
  const [writingAnswers, setWritingAnswers] = useState({}); // { question_no: text }
  const [timeLeft, setTimeLeft]   = useState(SECTION_TIME);
  const [submitting, setSubmitting] = useState(false);

  const activeSection = sectionOrder[activeIdx];
  const isWriting = activeSection === "writing";
  const questions = sectionData[activeSection] || [];
  const q = !isWriting ? questions[current] : null;
  const answered = answers.filter(a => a > 0).length;

  useEffect(() => {
    if (phase !== "running" || isWriting) return;
    if (timeLeft <= 0) { submitSection(); return; }
    const t = setTimeout(() => setTimeLeft(s => s - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, phase, isWriting]);

  function toggleSection(name) {
    setIncluded(prev => ({ ...prev, [name]: !prev[name] }));
  }

  async function startExam() {
    const order = SECTION_ORDER.filter(s => included[s]);
    if (order.length === 0) return;
    setPhase("loading");
    try {
      const res = await API.post("/kmate/exam/real/generate", { exam_no: EXAM_NO, sections: order });
      setSectionData(res.data);
      setSectionOrder(order);
      setSectionResults({});
      setActiveIdx(0);
      setCurrent(0);
      const first = order[0];
      if (first === "writing") {
        setWritingAnswers({});
      } else {
        setAnswers(new Array((res.data[first] || []).length).fill(0));
      }
      setTimeLeft(SECTION_TIME);
      setPhase("running");
    } catch {
      setPhase("setup");
      alert("❌ Failed to generate exam. Make sure both servers are running.");
    }
  }

  async function submitSection() {
    if (submitting) return;
    setSubmitting(true);
    setPhase("loading");
    try {
      let payload;
      if (isWriting) {
        payload = { exam_no: EXAM_NO, sections: { writing: { answers: writingAnswers } }, language: lang };
      } else {
        payload = { exam_no: EXAM_NO, sections: { [activeSection]: { questions, answers } }, language: lang };
      }
      const res = await API.post("/kmate/exam/real/check", payload);
      const result = res.data.sections[activeSection];
      setSectionResults(prev => ({ ...prev, [activeSection]: result }));

      const isLast = activeIdx === sectionOrder.length - 1;
      setPhase(isLast ? "results" : "transition");
    } catch {
      setPhase("running");
      alert("❌ Submission failed.");
    } finally {
      setSubmitting(false);
    }
  }

  function continueToNextSection() {
    const nextIdx = activeIdx + 1;
    const nextSection = sectionOrder[nextIdx];
    setActiveIdx(nextIdx);
    setCurrent(0);
    if (nextSection === "writing") {
      setWritingAnswers({});
    } else {
      setAnswers(new Array((sectionData[nextSection] || []).length).fill(0));
    }
    setTimeLeft(SECTION_TIME);
    setPhase("running");
  }

  function reset() {
    setPhase("setup");
    setSectionData({});
    setSectionResults({});
    setSectionOrder([]);
    setActiveIdx(0);
    setCurrent(0);
    setAnswers([]);
    setWritingAnswers({});
  }

  const anySelected = SECTION_ORDER.some(s => included[s]);

  // ── SETUP ─────────────────────────────
  if (phase === "setup") return (
    <div style={s.layout}>
      <Sidebar />
      <main style={s.main}>
        <div style={s.hero}>
          <div style={s.heroIcon}>📜</div>
          <h1 style={s.heroTitle}>Official Exam Paper — Random Official TOPIK Exam Questions</h1>
          <p style={s.heroSub}>The real questions, real audio, and real answer key from an actual past exam.<br />Writing is graded by K.Mate against the official model answer.</p>
        </div>

        <div style={s.settingsCard}>
          <label style={s.sLabel}>Sections</label>
          <div style={s.sectionToggleRow}>
            {SECTION_ORDER.map(name => (
              <button key={name}
                style={{ ...s.sectionToggle, ...(included[name] ? s.sectionToggleActive : {}) }}
                onClick={() => toggleSection(name)}>
                <span style={{ fontSize: "28px" }}>{SECTION_META[name].icon}</span>
                <span style={{ fontWeight: 700 }}>{SECTION_META[name].label}</span>
                <span style={s.sectionToggleCheck}>{included[name] ? "✅ Included" : "☐ Skip"}</span>
              </button>
            ))}
          </div>

          <div style={s.settingsSection}>
            <label style={s.sLabel}>Feedback Language</label>
            <div style={s.optRow}>
              {[
                { val: "English", label: "🇬🇧 English" },
                { val: "Korean",  label: "🇰🇷 Korean"  },
                { val: "Burmese", label: "🇲🇲 Burmese" },
              ].map(l => (
                <button key={l.val} style={{ ...s.optBtn, ...(lang === l.val ? s.optActive : {}) }}
                  onClick={() => setLang(l.val)}>{l.label}</button>
              ))}
            </div>
          </div>

          <div style={s.settingsInfo}>
            🎧 Listening: 47 (real audio) &nbsp;|&nbsp; 📖 Reading: 42 &nbsp;|&nbsp; ✍️ Writing: 4 (free-text, AI-graded)
          </div>

          <div style={s.settingsBtns}>
            <button style={s.backBtn} onClick={() => navigate("/exam")}>← Back</button>
            <button style={{ ...s.beginBtn, ...(anySelected ? {} : s.beginBtnDisabled) }}
              disabled={!anySelected} onClick={startExam}>Begin Official Exam →</button>
          </div>
        </div>
      </main>
    </div>
  );

  // ── LOADING ───────────────────────────
  if (phase === "loading") return (
    <div style={s.layout}>
      <Sidebar />
      <main style={{ ...s.main, ...s.center }}>
        <div style={s.loadingBox}>
          <div style={s.loadingIcon}>⏳</div>
          <h3 style={s.loadingText}>Preparing your exam...</h3>
          <p style={s.loadingSub}>{submitting ? "K.Mate is grading your answers" : "Loading the official paper"}</p>
        </div>
      </main>
    </div>
  );

  // ── TRANSITION ─────────────────────────
  if (phase === "transition") {
    const done = sectionResults[activeSection];
    const next = sectionOrder[activeIdx + 1];
    return (
      <div style={s.layout}>
        <Sidebar />
        <main style={{ ...s.main, ...s.center }}>
          <div style={s.loadingBox}>
            <div style={s.loadingIcon}>✅</div>
            <h3 style={s.loadingText}>{SECTION_META[activeSection].label} Complete!</h3>
            <p style={s.loadingSub}>Score: {done?.score}/{done?.total}</p>
            <button style={{ ...s.beginBtn, marginTop: "20px" }} onClick={continueToNextSection}>
              Continue to {SECTION_META[next].label} {SECTION_META[next].icon} →
            </button>
          </div>
        </main>
      </div>
    );
  }

  // ── RUNNING: WRITING ──────────────────
  if (phase === "running" && isWriting) return (
    <div style={s.layout}>
      <Sidebar />
      <main style={s.examMain}>
        <div style={s.examHeader}>
          <div style={s.examTitle}>✍️ Writing Section</div>
          <div style={s.examMeta}>
            <span style={s.metaChip}>{Object.keys(writingAnswers).length}/{questions.length} Answered</span>
          </div>
        </div>

        {questions.map(wq => (
          <div key={wq.question_no} style={s.qCard}>
            <div style={s.qNum}>Question {wq.question_no} &nbsp;·&nbsp; {wq.points} points</div>
            <div style={{ ...s.qText, whiteSpace: "pre-line" }}>{wq.prompt}</div>

            {wq.blank_count ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {Array.from({ length: wq.blank_count }).map((_, i) => (
                  <textarea key={i}
                    style={s.blankInput}
                    placeholder={`㉠/㉡ blank ${i + 1} answer...`}
                    value={(writingAnswers[wq.question_no] || ["", ""])[i] || ""}
                    onChange={e => {
                      const arr = [...(writingAnswers[wq.question_no] || ["", ""])];
                      arr[i] = e.target.value;
                      setWritingAnswers(prev => ({ ...prev, [wq.question_no]: arr.join("\n") }));
                    }}
                  />
                ))}
              </div>
            ) : (
              <>
                <textarea
                  style={s.essayInput}
                  placeholder="Write your answer here..."
                  value={writingAnswers[wq.question_no] || ""}
                  onChange={e => setWritingAnswers(prev => ({ ...prev, [wq.question_no]: e.target.value }))}
                />
                <div style={s.charCounter}>
                  {(writingAnswers[wq.question_no] || "").length} / {wq.min_chars}-{wq.max_chars} characters
                </div>
              </>
            )}
          </div>
        ))}

        <div style={s.examNavRow}>
          <div />
          <button style={s.navSubmit} onClick={submitSection}>
            ✅ Submit Writing ({Object.keys(writingAnswers).length}/{questions.length} answered)
          </button>
        </div>
      </main>
    </div>
  );

  // ── RUNNING: LISTENING / READING ──────
  if (phase === "running" && q) return (
    <div style={s.layout}>
      <Sidebar />
      <main style={s.examMain}>
        <div style={s.examHeader}>
          <div style={s.examTitle}>{SECTION_META[activeSection].icon} {SECTION_META[activeSection].label} Section</div>
          <div style={s.examMeta}>
            <span style={{ ...s.metaChip, ...(timeLeft < 300 ? s.metaChipDanger : {}) }}>⏱️ {formatTime(timeLeft)}</span>
            <span style={s.metaChip}>{answered}/{questions.length} Answered</span>
            <span style={s.metaChip}>Q{q.question_no}</span>
          </div>
        </div>

        {activeSection === "listening" && (
          <div style={s.audioBar}>
            <div style={s.audioBarLabel}>🎧 Official Listening Audio — plays continuously, same as the real exam</div>
            <audio controls src={questions[0]?.audio_url} style={{ width: "100%" }} />
          </div>
        )}

        <div style={s.examProgress}>
          <div style={{ ...s.examProgressFill, width: `${((current+1)/questions.length)*100}%` }} />
        </div>

        <div style={s.qNav}>
          {questions.map((qq, i) => (
            <button key={qq.question_no} onClick={() => setCurrent(i)}
              style={{
                ...s.qDot,
                background: i === current ? "#3B37CC" : answers[i] > 0 ? "#10b981" : "#e5e7eb",
                color: i === current || answers[i] > 0 ? "#fff" : "#6b7280",
              }}>{qq.question_no}</button>
          ))}
        </div>

        <div style={s.qCard}>
          <div style={s.qNum}>Question {q.question_no}</div>
          <div style={{ ...s.qText, whiteSpace: "pre-line" }}>{q.q}</div>
          <div style={s.optionsGrid}>
            {q.opts.map((opt, i) => (
              <button key={i}
                style={{
                  ...s.optChoice,
                  ...(answers[current] === i+1 ? s.optChosen : {})
                }}
                onClick={() => { const a = [...answers]; a[current] = i+1; setAnswers(a); }}
              >
                <span style={s.optSymbol}>{symbols[i]}</span>
                <span>{opt}</span>
              </button>
            ))}
          </div>
        </div>

        <div style={s.examNavRow}>
          <button style={s.navPrev} disabled={current === 0} onClick={() => setCurrent(c => c-1)}>← Previous</button>
          <div style={{ display: "flex", gap: "10px" }}>
            {current < questions.length-1
              ? <button style={s.navNext} onClick={() => setCurrent(c => c+1)}>Next →</button>
              : <button style={s.navSubmit} onClick={submitSection}>
                  ✅ Submit {SECTION_META[activeSection].label} ({answered}/{questions.length} answered)
                </button>
            }
          </div>
        </div>
      </main>
    </div>
  );

  // ── RESULTS ───────────────────────────
  if (phase === "results") {
    const mcqScore = ["listening", "reading"].reduce((sum, name) => sum + (sectionResults[name]?.score || 0), 0);
    const mcqTotal = ["listening", "reading"].reduce((sum, name) => sum + (sectionResults[name]?.total || 0), 0);
    const writingScore = sectionResults.writing?.score || 0;
    const writingTotal = sectionResults.writing?.total || 0;
    const overallScore = mcqScore + writingScore;
    const overallTotal = mcqTotal + writingTotal;
    const pct = overallTotal ? Math.round((overallScore / overallTotal) * 100) : 0;
    const grade = pct >= 80 ? { label: "Excellent! 🎉", color: "#10b981" }
                : pct >= 60 ? { label: "Good Job! 👍",   color: "#3B37CC" }
                :             { label: "Keep Studying 💪", color: "#f59e0b" };

    return (
      <div style={s.layout}>
        <Sidebar />
        <main style={s.main}>
          <div style={s.resultHero}>
            <div style={s.bigScore}>{overallScore}<span style={s.bigScoreTotal}>/{overallTotal}</span></div>
            <div style={{ color: grade.color, fontSize: "20px", fontWeight: 700 }}>{grade.label}</div>
            <div style={s.pctBar}>
              <div style={{ ...s.pctFill, width: `${pct}%`, background: grade.color }} />
            </div>
            <div style={s.pctLabel}>{pct}% Overall Score</div>
          </div>

          {sectionOrder.map(name => {
            const r = sectionResults[name];
            if (!r) return null;
            return (
              <div key={name} style={s.sectionResultBlock}>
                <h3 style={s.sectionResultTitle}>{SECTION_META[name].icon} {SECTION_META[name].label} — {r.score}/{r.total}</h3>

                {name === "writing" ? (
                  r.results.map(item => (
                    <div key={item.question_no} style={s.writingResultItem}>
                      <div style={s.resultHeader}>
                        <span style={s.resultQ}>Q{item.question_no}</span>
                        <span style={{ color: "#3B37CC", fontWeight: 700 }}>{item.score}/{item.max_points} points</span>
                      </div>
                      <div style={s.resultQText}>{item.feedback}</div>
                    </div>
                  ))
                ) : (
                  <div style={s.resultGrid}>
                    {r.results.map((item, i) => (
                      <div key={i} style={{ ...s.resultItem, borderLeft: `4px solid ${item.is_correct ? "#10b981" : "#ef4444"}` }}>
                        <div style={s.resultHeader}>
                          <span style={s.resultQ}>Q{i+1}</span>
                          <span style={{ color: item.is_correct ? "#10b981" : "#ef4444", fontWeight: 700 }}>
                            {item.is_correct ? "✅ Correct" : "❌ Wrong"}
                          </span>
                        </div>
                        <div style={{ ...s.resultQText, whiteSpace: "pre-line" }}>{item.question}</div>
                        <div style={s.resultAnswer}>
                          Correct: <strong>{symbols[item.correct_answer-1]} {item.options[item.correct_answer-1]}</strong>
                          {!item.is_correct && <> &nbsp;|&nbsp; You: <span style={{color:"#ef4444"}}>{symbols[item.user_answer-1]} {item.options[item.user_answer-1]}</span></>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {name !== "writing" && (
                  <div style={s.explanationCard}>
                    <h3 style={s.expTitle}>🤖 K.Mate's Explanation — {SECTION_META[name].label}</h3>
                    <div style={s.expText} dangerouslySetInnerHTML={{ __html: formatText(r.explanation) }} />
                  </div>
                )}
              </div>
            );
          })}

          <div style={s.resultBtns}>
            <button style={s.retryBtn} onClick={reset}>🔄 Try Again</button>
            <button style={s.homeBtn} onClick={() => navigate("/exam")}>🏠 Back to Exam Home</button>
          </div>
        </main>
      </div>
    );
  }

  return null;
}

const s = {
  layout: { display: "flex", minHeight: "100vh", background: "#f5f5f5" },
  main: { marginLeft: "240px", flex: 1, padding: "32px 40px" },
  examMain: { marginLeft: "240px", flex: 1, padding: "24px 40px", display: "flex", flexDirection: "column" },
  center: { display: "flex", alignItems: "center", justifyContent: "center" },

  hero: { textAlign: "center", padding: "40px 20px 32px", background: "linear-gradient(135deg,#3B37CC,#7c3aed)", borderRadius: "20px", color: "#fff", marginBottom: "28px" },
  heroIcon: { fontSize: "48px", marginBottom: "14px" },
  heroTitle: { fontSize: "28px", fontWeight: 800, marginBottom: "10px" },
  heroSub: { fontSize: "15px", opacity: 0.85, lineHeight: 1.7 },

  settingsCard: { background: "#fff", borderRadius: "16px", padding: "36px", border: "1px solid #e5e7eb", maxWidth: "680px", margin: "0 auto" },
  sLabel: { display: "block", fontSize: "14px", fontWeight: 600, color: "#374151", marginBottom: "10px" },
  sectionToggleRow: { display: "flex", gap: "12px", marginBottom: "28px" },
  sectionToggle: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", padding: "20px 12px", border: "2px solid #e5e7eb", borderRadius: "14px", background: "#fff", color: "#6b7280" },
  sectionToggleActive: { borderColor: "#3B37CC", background: "#ede9fe", color: "#3B37CC" },
  sectionToggleCheck: { fontSize: "12px", fontWeight: 600 },
  settingsSection: { marginBottom: "24px" },
  optRow: { display: "flex", gap: "10px", flexWrap: "wrap" },
  optBtn: { flex: 1, padding: "10px 16px", border: "2px solid #e5e7eb", borderRadius: "10px", fontSize: "14px", fontWeight: 500, background: "#fff", color: "#6b7280", minWidth: "100px" },
  optActive: { borderColor: "#3B37CC", background: "#ede9fe", color: "#3B37CC", fontWeight: 700 },
  settingsInfo: { background: "#f5f5f5", padding: "12px 16px", borderRadius: "10px", fontSize: "13px", color: "#6b7280", textAlign: "center", marginBottom: "24px" },
  settingsBtns: { display: "flex", gap: "12px" },
  backBtn: { flex: 1, padding: "12px", border: "1.5px solid #e5e7eb", borderRadius: "10px", background: "#fff", color: "#6b7280", fontSize: "15px", fontWeight: 600 },
  beginBtn: { flex: 2, padding: "12px", background: "#3B37CC", color: "#fff", border: "none", borderRadius: "10px", fontSize: "15px", fontWeight: 700 },
  beginBtnDisabled: { background: "#c7c7e8", cursor: "not-allowed" },

  loadingBox: { textAlign: "center", background: "#fff", padding: "48px", borderRadius: "16px", border: "1px solid #e5e7eb" },
  loadingIcon: { fontSize: "48px", marginBottom: "16px" },
  loadingText: { fontSize: "20px", fontWeight: 700, color: "#1a1a2e", marginBottom: "8px" },
  loadingSub: { fontSize: "14px", color: "#6b7280" },

  examHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" },
  examTitle: { fontSize: "20px", fontWeight: 700, color: "#1a1a2e" },
  examMeta: { display: "flex", gap: "8px" },
  metaChip: { background: "#ede9fe", color: "#3B37CC", padding: "4px 12px", borderRadius: "20px", fontSize: "13px", fontWeight: 600 },
  metaChipDanger: { background: "#fee2e2", color: "#ef4444" },
  audioBar: { background: "#1a1a3e", borderRadius: "14px", padding: "16px 20px", marginBottom: "16px" },
  audioBarLabel: { color: "#fff", fontSize: "13px", fontWeight: 600, marginBottom: "10px" },
  examProgress: { height: "6px", background: "#e5e7eb", borderRadius: "4px", marginBottom: "16px", overflow: "hidden" },
  examProgressFill: { height: "100%", background: "#3B37CC", borderRadius: "4px", transition: "width 0.3s" },
  qNav: { display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "20px", maxHeight: "90px", overflowY: "auto" },
  qDot: { width: "32px", height: "32px", borderRadius: "8px", fontSize: "13px", fontWeight: 700, border: "none", cursor: "pointer" },
  qCard: { background: "#fff", borderRadius: "16px", padding: "28px", border: "1px solid #e5e7eb", marginBottom: "20px" },
  qNum: { fontSize: "13px", color: "#3B37CC", fontWeight: 700, marginBottom: "12px", textTransform: "uppercase", letterSpacing: "0.5px" },
  qText: { fontSize: "16px", fontWeight: 600, color: "#1a1a2e", lineHeight: 1.8, marginBottom: "24px", padding: "16px", background: "#f5f5f5", borderRadius: "10px", borderLeft: "4px solid #3B37CC" },
  optionsGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" },
  optChoice: { display: "flex", alignItems: "center", gap: "12px", padding: "14px 16px", border: "2px solid #e5e7eb", borderRadius: "10px", fontSize: "15px", background: "#fff", color: "#1a1a2e", textAlign: "left", cursor: "pointer", outline: "none" },
  optChosen: { borderColor: "#3B37CC", background: "#ede9fe", color: "#3B37CC", fontWeight: 600 },
  optSymbol: { fontSize: "18px", fontWeight: 700, color: "#3B37CC", minWidth: "24px" },
  examNavRow: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  navPrev: { padding: "10px 24px", border: "1.5px solid #e5e7eb", borderRadius: "10px", background: "#fff", color: "#6b7280", fontSize: "14px", fontWeight: 600 },
  navNext: { padding: "10px 24px", background: "#3B37CC", color: "#fff", border: "none", borderRadius: "10px", fontSize: "14px", fontWeight: 600 },
  navSubmit: { padding: "10px 24px", background: "#10b981", color: "#fff", border: "none", borderRadius: "10px", fontSize: "14px", fontWeight: 700 },

  blankInput: { width: "100%", padding: "12px", border: "2px solid #e5e7eb", borderRadius: "10px", fontSize: "14px", fontFamily: "inherit", minHeight: "50px", resize: "vertical" },
  essayInput: { width: "100%", padding: "14px", border: "2px solid #e5e7eb", borderRadius: "10px", fontSize: "14px", fontFamily: "inherit", minHeight: "160px", resize: "vertical", lineHeight: 1.7 },
  charCounter: { fontSize: "12px", color: "#6b7280", marginTop: "6px", textAlign: "right" },

  resultHero: { background: "#fff", borderRadius: "16px", padding: "32px", textAlign: "center", border: "1px solid #e5e7eb", marginBottom: "24px" },
  bigScore: { fontSize: "72px", fontWeight: 800, color: "#3B37CC", lineHeight: 1 },
  bigScoreTotal: { fontSize: "40px", color: "#9ca3af" },
  pctBar: { height: "8px", background: "#e5e7eb", borderRadius: "4px", margin: "16px auto 8px", maxWidth: "300px", overflow: "hidden" },
  pctFill: { height: "100%", borderRadius: "4px" },
  pctLabel: { fontSize: "16px", color: "#6b7280" },
  sectionResultBlock: { marginBottom: "32px" },
  sectionResultTitle: { fontSize: "18px", fontWeight: 700, color: "#1a1a2e", marginBottom: "14px" },
  resultGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" },
  resultItem: { background: "#fff", borderRadius: "12px", padding: "16px", border: "1px solid #e5e7eb" },
  writingResultItem: { background: "#fff", borderRadius: "12px", padding: "16px", border: "1px solid #e5e7eb", marginBottom: "12px" },
  resultHeader: { display: "flex", justifyContent: "space-between", marginBottom: "6px" },
  resultQ: { fontSize: "12px", fontWeight: 700, color: "#3B37CC", textTransform: "uppercase" },
  resultQText: { fontSize: "14px", color: "#1a1a2e", marginBottom: "8px", lineHeight: 1.5 },
  resultAnswer: { fontSize: "13px", color: "#6b7280" },
  explanationCard: { background: "#fff", borderRadius: "16px", padding: "24px", border: "1px solid #e5e7eb" },
  expTitle: { fontSize: "16px", fontWeight: 700, color: "#1a1a2e", marginBottom: "16px" },
  expText: { fontSize: "14px", lineHeight: 1.9, color: "#374151" },
  resultBtns: { display: "flex", gap: "12px" },
  retryBtn: { flex: 1, padding: "13px", background: "#3B37CC", color: "#fff", border: "none", borderRadius: "10px", fontSize: "15px", fontWeight: 700 },
  homeBtn: { flex: 1, padding: "13px", background: "#fff", color: "#374151", border: "1.5px solid #e5e7eb", borderRadius: "10px", fontSize: "15px", fontWeight: 600 },
};
