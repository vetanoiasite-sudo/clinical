"use client";

import { useEffect, useState } from "react";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useLocale } from "@/contexts/LocaleContext";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import LoadingOverlay from "@/components/ui/LoadingOverlay";

export default function AppShell() {
  const { user, ready } = useAuth();
  const { locale } = useLocale();
  const navigate = useNavigate();
  const pathname = useLocation().pathname;
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    if (ready && !user) navigate(`/${locale}/login`, { replace: true });
  }, [ready, user, navigate, locale]);

  // close the mobile drawer whenever the route changes
  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  if (!ready || !user) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
        <span className="spinner spinner-brand" style={{ width: 32, height: 32 }} />
      </div>
    );
  }

  return (
    <div className="shell">
      {/* The boot splash, shown inside the app: it watches the in-flight API
          count, so every screen has it without each page wiring its own state. */}
      <LoadingOverlay />
      <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />
      {navOpen && <div className="scrim" onClick={() => setNavOpen(false)} aria-hidden />}
      <div className="main">
        <Topbar onMenu={() => setNavOpen(true)} />
        {/* key={pathname} remounts this on every navigation, so the fade-up
            defined on .content (globals.css) replays on each page — without
            it, React keeps this same div across routes and the CSS
            animation never re-triggers. */}
        <div className="content" key={pathname}><Outlet /></div>
      </div>
    </div>
  );
}
