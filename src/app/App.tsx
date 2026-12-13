import { lazy, Suspense } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AuthPortal } from "./components/AuthPortal";
import { LandingPage } from "./components/landing/LandingPage";

// The portal pulls in Mapbox; keep it out of the landing bundle.
const Dashboard = lazy(() => import("./components/Dashboard").then((m) => ({ default: m.Dashboard })));
const DocumentationPage = lazy(() =>
  import("./components/DocumentationPage").then((m) => ({ default: m.DocumentationPage }))
);

function Spinner() {
  return (
    <div className="h-screen w-screen flex items-center justify-center bg-[#F4F4F4]">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1A1A1A]"></div>
    </div>
  );
}

/** Auth0 sets this cookie for signed-in sessions; returning from login carries ?code=. */
const mayBeSignedIn = () =>
  document.cookie.includes(".is.authenticated=true") || new URLSearchParams(window.location.search).has("code");

export default function App() {
  const { isAuthenticated, isLoading } = useAuth0();

  // Visitors with no session see the landing page immediately instead of a spinner.
  if (isLoading && mayBeSignedIn()) {
    return <Spinner />;
  }

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<AuthPortal />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/docs" element={<DocumentationPage />} />
        <Route path="/home" element={<LandingPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
