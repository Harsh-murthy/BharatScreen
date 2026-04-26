"use client";
import { signIn } from "next-auth/react";
import { useState } from "react";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    await signIn("google", { callbackUrl: "/dashboard" });
  };

  return (
    <div className="min-h-screen bg-[#0a0d0f] flex items-center justify-center px-4">
      {/* Background grid */}
      <div className="fixed inset-0 opacity-20"
        style={{ backgroundImage: "linear-gradient(rgba(26,127,90,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(26,127,90,0.3) 1px, transparent 1px)", backgroundSize: "40px 40px" }} />

      <div className="relative z-10 w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-[#1a7f5a] flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
                <polyline points="16 7 22 7 22 13" />
              </svg>
            </div>
            <span className="text-xl font-semibold tracking-tight">BharatScreen</span>
          </div>
          <p className="text-sm text-white/40 font-light">AI-powered Indian stock screener</p>
        </div>

        {/* Card */}
        <div className="glass rounded-2xl p-8">
          <h1 className="text-lg font-medium text-white mb-1">Sign in to your account</h1>
          <p className="text-sm text-white/40 mb-8">Access is restricted to authorised emails only.</p>

          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-white text-[#0a0d0f] rounded-xl py-3 px-4 font-medium text-sm hover:bg-white/90 transition-colors disabled:opacity-60"
          >
            {loading ? (
              <svg className="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
            )}
            {loading ? "Signing in…" : "Continue with Google"}
          </button>

          <div className="mt-6 p-3 rounded-lg bg-[#1a7f5a]/10 border border-[#1a7f5a]/20">
            <p className="text-xs text-[#4ade80]/80 leading-relaxed">
              Only email addresses added to <code className="font-mono bg-white/10 px-1 rounded">ALLOWED_EMAILS</code> in your environment can sign in.
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-white/20 mt-6">
          BharatScreen · NSE/BSE · Powered by Claude AI
        </p>
      </div>
    </div>
  );
}
