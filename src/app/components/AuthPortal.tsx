import { useState } from "react";
import { motion } from "motion/react";
import { useAuth0 } from "@auth0/auth0-react";

export function AuthPortal() {
  const { loginWithRedirect } = useAuth0();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginWithRedirect();
  };

  return (
    <div className="size-full flex items-center justify-center bg-[#F4F4F4]">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md px-8"
      >
        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="text-center mb-12">
            <h1 className="text-4xl tracking-tight mb-2 font-mono" style={{ fontWeight: 500 }}>
              RAINUSE NEXUS
            </h1>
            <div className="h-px bg-[#1A1A1A] w-16 mx-auto mt-6" />
          </div>

          <div className="space-y-6 flex justify-center pb-8">
            {/* The login form was removed to use Auth0 redirect instead */}
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            className="w-full bg-[#1A1A1A] text-[#F4F4F4] py-4 hover:bg-[#2A2A2A] transition-colors"
            style={{ fontSize: "12px", letterSpacing: "0.15em", fontWeight: 500 }}
          >
            LOGIN / SIGN UP WITH AUTH0
          </button>

          <div className="text-center pt-12">
            <svg width="140" height="24" viewBox="0 0 140 24" className="mx-auto opacity-60">
              <text
                x="50%"
                y="50%"
                dominantBaseline="middle"
                textAnchor="middle"
                fill="#1A1A1A"
                style={{ fontSize: "14px", fontWeight: 600, letterSpacing: "0.15em", fontFamily: "IBM Plex Mono, monospace" }}
              >
                GRUNDFOS
              </text>
            </svg>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
