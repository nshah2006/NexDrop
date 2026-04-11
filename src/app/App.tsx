import { useState } from "react";
import { AuthPortal } from "./components/AuthPortal";
import { Dashboard } from "./components/Dashboard";

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  if (!isAuthenticated) {
    return <AuthPortal onAuthenticate={() => setIsAuthenticated(true)} />;
  }

  return <Dashboard />;
}