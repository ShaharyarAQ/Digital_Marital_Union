import { Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import { useWallet } from "./context/WalletContext";

export default function App() {
  const { isConnected } = useWallet();

  return (
    <Routes>
      <Route path="/" element={isConnected ? <Navigate to="/dashboard" /> : <LoginPage />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}