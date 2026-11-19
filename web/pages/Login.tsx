"use client";

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLocale } from "@/contexts/LocaleContext";
import { useAuth } from "@/contexts/AuthContext";
import { ApiError } from "@/lib/api/client";

export default function LoginPage() {
  const { t, locale } = useLocale();
  const { login } = useAuth();
  const navigate = useNavigate();

  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!company || !email || !password) {
      setError(t("login.invalid"));
      return;
    }
    setLoading(true);
    try {
      await login(email, password, company.trim());
      navigate(`/${locale}/doctor-schedule`);
    } catch (err) {
      if (err instanceof Error && err.message === "noPerms") {
        setError(t("login.noPerms"));
      } else if (err instanceof ApiError && (err.code === "network" || err.code === "bad-response")) {
        setError(t("login.network"));
      } else {
        setError(t("login.invalid"));
      }
      setLoading(false);
    }
  };

  return (
    <div className="login-wrap">
      <div className="login-brand">
        <div className="brand-mark">
          <i>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M2 12h4l2.5-6 3 11 2.5-7h2.5l1.5 3H22" stroke="var(--text-on-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </i>
          <span style={{ fontSize: 20, fontWeight: 800 }}>{t("appNameMark")}</span>
        </div>

        <div>
          <h1>{t("login.heroTitle")}<br /><span>{t("login.heroTitleAccent")}</span></h1>
          <p>{t("login.asideDesc")}</p>
        </div>

        <div className="pulse-wrap">
          <svg viewBox="0 0 400 80" width="100%" height="80" preserveAspectRatio="none" aria-hidden="true">
            <path className="pulse-path" d="M0,42 L50,42 L64,14 L80,66 L94,42 L150,42 L164,22 L180,58 L196,42 L400,42" fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" />
            <path d="M0,42 L50,42 L64,14 L80,66 L94,42 L150,42 L164,22 L180,58 L196,42 L400,42" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
          </svg>
        </div>
      </div>

      <div className="login-panel">
        <div className="login-card-wrap">
          <div className="login-card-shadow" aria-hidden="true" />
          <form className="login-card" style={{ background: "var(--surface)", display: "flex", flexDirection: "column", gap: 22 }} onSubmit={submit}>

            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <h2 style={{ margin: 0, fontSize: 23, fontWeight: 800, color: "var(--ink)" }}>{t("login.title")}</h2>
              <p style={{ margin: 0, fontSize: "13.5px", color: "var(--ink-soft)" }}>{t("login.subtitle")}</p>
            </div>

            {error && (
              <div style={{ background: "var(--color-danger-soft)", border: "1px solid var(--line)", borderRadius: "var(--radius-base)", padding: "10px 14px", color: "var(--color-danger)", fontSize: 13 }}>
                {error}
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <label style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                <span style={{ fontSize: 12, color: "var(--ink)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.04em" }}>{t("login.email")}</span>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off"
                  className="input" style={{ background: "var(--bg)" }} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                <span style={{ fontSize: 12, color: "var(--ink)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.04em" }}>{t("login.password")}</span>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password"
                  className="input" style={{ background: "var(--bg)" }} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                <span style={{ fontSize: 12, color: "var(--ink)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.04em" }}>{t("login.company")}</span>
                <input type="text" value={company} onChange={(e) => setCompany(e.target.value)} autoComplete="off"
                  className="input" style={{ background: "var(--bg)" }} />
              </label>
            </div>

            <button type="submit" disabled={loading} className="btn btn-brand" style={{ width: "100%", padding: 15, fontSize: "14.5px" }}>
              {loading ? <span className="spinner" /> : t("action.signIn")}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
