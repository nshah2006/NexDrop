import { useState } from "react";
import { motion } from "motion/react";

interface AuthPortalProps {
  onAuthenticate: () => void;
}

export function AuthPortal({ onAuthenticate }: AuthPortalProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAuthenticate();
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

          <div className="space-y-6">
            <div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="EMAIL"
                className="w-full bg-transparent border-0 border-b border-[#1A1A1A] px-0 py-3 text-[#1A1A1A] placeholder:text-[#6B6B6B] focus:outline-none focus:border-[#1A1A1A] focus:ring-0 transition-all"
                style={{ fontSize: "14px", letterSpacing: "0.05em" }}
              />
            </div>

            <div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="PASSWORD"
                className="w-full bg-transparent border-0 border-b border-[#1A1A1A] px-0 py-3 text-[#1A1A1A] placeholder:text-[#6B6B6B] focus:outline-none focus:border-[#1A1A1A] focus:ring-0 transition-all"
                style={{ fontSize: "14px", letterSpacing: "0.05em" }}
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-[#1A1A1A] text-[#F4F4F4] py-4 hover:bg-[#2A2A2A] transition-colors"
            style={{ fontSize: "12px", letterSpacing: "0.15em", fontWeight: 500 }}
          >
            ENTER THE NEXUS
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
