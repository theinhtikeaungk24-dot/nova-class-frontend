import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import KMate from "./pages/KMate";
import Classroom from "./pages/Classroom";
import Settings from "./pages/Settings";
import Exam from "./pages/Exam";
import FullExam from "./pages/FullExam";
import RealExam from "./pages/RealExam";

function ProtectedRoute({ children }) {
  const token = localStorage.getItem("nova_token");
  return token ? children : <Navigate to="/login" />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/kmate" element={<ProtectedRoute><KMate /></ProtectedRoute>} />
        <Route path="/classroom" element={<ProtectedRoute><Classroom /></ProtectedRoute>} />
        <Route path="/exam"     element={<ProtectedRoute><Exam /></ProtectedRoute>} />
        <Route path="/exam-full" element={<ProtectedRoute><FullExam /></ProtectedRoute>} />
        <Route path="/exam-real" element={<ProtectedRoute><RealExam /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}
