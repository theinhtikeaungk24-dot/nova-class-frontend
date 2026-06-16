import Sidebar from "../components/Sidebar";
import { useNavigate } from "react-router-dom";

const courses = [
  { id: 1, title: "Advanced Korean II",       level: "TOPIK II",  students: 14, progress: 72, status: "ACTIVE",    color: "#d1fae5", textColor: "#065f46" },
  { id: 2, title: "TOPIK Prep (Intensive)",   level: "TOPIK II",  students: 8,  progress: 65, status: "UPCOMING",  color: "#dbeafe", textColor: "#1e40af" },
  { id: 3, title: "Korean Grammar Basics",    level: "TOPIK I",   students: 22, progress: 90, status: "ACTIVE",    color: "#d1fae5", textColor: "#065f46" },
  { id: 4, title: "Korean Vocabulary 500",    level: "TOPIK II",  students: 6,  progress: 40, status: "UPCOMING",  color: "#dbeafe", textColor: "#1e40af" },
];

export default function Classroom() {
  const navigate = useNavigate();
  return (
    <div style={s.layout}>
      <Sidebar />
      <main style={s.main}>
        <div style={s.topbar}>
          <div>
            <h2 style={s.title}>🎓 Classroom</h2>
            <p style={s.sub}>Manage your Korean learning journey</p>
          </div>
          <button style={s.newBtn}>+ Create Class</button>
        </div>

        {/* Stats */}
        <div style={s.statsRow}>
          {[
            { icon: "📚", label: "Total Classes",   value: courses.length },
            { icon: "✅", label: "Active Classes",   value: courses.filter(c => c.status === "ACTIVE").length },
            { icon: "👥", label: "Total Students",   value: courses.reduce((a, c) => a + c.students, 0) },
            { icon: "📈", label: "Avg Progress",     value: Math.round(courses.reduce((a,c) => a+c.progress,0)/courses.length) + "%" },
          ].map((s2, i) => (
            <div key={i} style={s.statCard}>
              <span style={s.statIcon}>{s2.icon}</span>
              <div style={s.statVal}>{s2.value}</div>
              <div style={s.statLabel}>{s2.label}</div>
            </div>
          ))}
        </div>

        {/* Course Grid */}
        <div style={s.grid}>
          {courses.map(c => (
            <div key={c.id} style={s.courseCard}>
              <div style={s.courseTop}>
                <span style={{ ...s.badge, background: c.color, color: c.textColor }}>{c.status}</span>
                <span style={s.level}>{c.level}</span>
              </div>
              <h3 style={s.courseTitle}>{c.title}</h3>
              <div style={s.courseMeta}>
                <span>👥 {c.students} students</span>
              </div>
              <div style={s.progressLabel}>
                <span style={s.progText}>Progress</span>
                <span style={s.progPct}>{c.progress}%</span>
              </div>
              <div style={s.progressBar}>
                <div style={{ ...s.progressFill, width: `${c.progress}%` }} />
              </div>
              <div style={s.courseActions}>
                <button style={s.viewBtn} onClick={() => navigate("/kmate")}>
                  {c.status === "ACTIVE" ? "Resume Lesson" : "Preview"}
                </button>
                <button style={s.kBtn} onClick={() => navigate("/kmate")}>🤖 K_MATE</button>
              </div>
            </div>
          ))}

          {/* Add New */}
          <div style={s.addCard}>
            <div style={s.addIcon}>+</div>
            <div style={s.addTitle}>Join or Create Class</div>
            <div style={s.addSub}>Start a new learning journey</div>
          </div>
        </div>
      </main>
    </div>
  );
}

const s = {
  layout: { display: "flex", minHeight: "100vh", background: "#f5f5f5" },
  main: { marginLeft: "240px", flex: 1, padding: "24px 32px" },
  topbar: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" },
  title: { fontSize: "22px", fontWeight: 700, color: "#1a1a2e" },
  sub: { fontSize: "13px", color: "#6b7280" },
  newBtn: { background: "#3B37CC", color: "#fff", padding: "10px 20px", borderRadius: "10px", fontSize: "14px", fontWeight: 600, border: "none" },
  statsRow: { display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "16px", marginBottom: "28px" },
  statCard: { background: "#fff", borderRadius: "12px", padding: "20px", textAlign: "center", border: "1px solid #e5e7eb" },
  statIcon: { fontSize: "24px", display: "block", marginBottom: "8px" },
  statVal: { fontSize: "28px", fontWeight: 700, color: "#3B37CC" },
  statLabel: { fontSize: "12px", color: "#6b7280", marginTop: "4px" },
  grid: { display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "20px" },
  courseCard: { background: "#fff", borderRadius: "14px", padding: "20px", border: "1px solid #e5e7eb", display: "flex", flexDirection: "column", gap: "10px" },
  courseTop: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  badge: { padding: "3px 10px", borderRadius: "20px", fontSize: "11px", fontWeight: 700 },
  level: { fontSize: "12px", color: "#6b7280", fontWeight: 600 },
  courseTitle: { fontSize: "16px", fontWeight: 700, color: "#1a1a2e" },
  courseMeta: { fontSize: "13px", color: "#6b7280" },
  progressLabel: { display: "flex", justifyContent: "space-between" },
  progText: { fontSize: "12px", color: "#6b7280" },
  progPct: { fontSize: "12px", fontWeight: 700, color: "#3B37CC" },
  progressBar: { height: "6px", background: "#e5e7eb", borderRadius: "4px", overflow: "hidden" },
  progressFill: { height: "100%", background: "#3B37CC", borderRadius: "4px" },
  courseActions: { display: "flex", gap: "8px", marginTop: "4px" },
  viewBtn: { flex: 1, padding: "8px", background: "#3B37CC", color: "#fff", borderRadius: "8px", fontSize: "13px", fontWeight: 600, border: "none" },
  kBtn: { padding: "8px 12px", background: "#f5f5f5", color: "#374151", borderRadius: "8px", fontSize: "13px", fontWeight: 600, border: "1px solid #e5e7eb" },
  addCard: { background: "#fff", borderRadius: "14px", padding: "20px", border: "2px dashed #e5e7eb", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "8px", cursor: "pointer", minHeight: "180px" },
  addIcon: { width: "48px", height: "48px", borderRadius: "50%", background: "#f5f5f5", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "28px", color: "#9ca3af" },
  addTitle: { fontSize: "15px", fontWeight: 700, color: "#1a1a2e" },
  addSub: { fontSize: "12px", color: "#6b7280" },
};
