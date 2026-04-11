import { useState } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import { AuthPortal } from "./components/AuthPortal";
import { Dashboard } from "./components/Dashboard";

export default function App() {
  const { isAuthenticated, isLoading } = useAuth0();

  if (isLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-[#F4F4F4]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1A1A1A]"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPortal />;
  }

  return <Dashboard />;
}