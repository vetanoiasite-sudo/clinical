"use client";

import { useNavigate } from "react-router-dom";
import { useLocale } from "@/contexts/LocaleContext";
import { useAuth } from "@/contexts/AuthContext";
import { type Locale } from "@/lib/i18n";
import { roleLabelKey } from "@/lib/types";
import { IconLogout, IconMenu } from "@/components/ui/Icons";

/* The canvas never designed a topbar — every screen is just sidebar + main.
 * This is this app's own minimal addition for the controls a real app needs
 * (logout, language) that a static mockup didn't have to show: flat, hairline,
 * no dark chrome, so it doesn't look like a ported piece of a different app. */
export default function Topbar({ onMenu }: { onMenu?: () => void }) {
  const { t, locale, switchLocale } = useLocale();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const initials = user?.name?.trim().charAt(0) ?? "؟";

  return (
    <header className="topbar">
      <button className="icon-btn menu-btn" aria-label={t("action.menu")} onClick={onMenu}>
        <IconMenu />
      </button>

      <div className="row gap-3 wrap">
        <div className="lang-switch">
          {(["ar", "en"] as Locale[]).map((l) => (
            <button key={l} className={locale === l ? "active" : ""} onClick={() => switchLocale(l)}>
              {l === "ar" ? "عربي" : "EN"}
            </button>
          ))}
        </div>

        <div className="row" style={{ gap: "var(--space-2)" }}>
          <div className="avatar">{initials}</div>
          <div className="col" style={{ lineHeight: 1.2 }}>
            <span style={{ fontWeight: 600, color: "var(--ink)", fontSize: "13px" }}>{user?.name}</span>
            <span style={{ fontSize: "12px", color: "var(--ink-soft)" }}>{user ? t(roleLabelKey[user.role]) : ""}</span>
          </div>
        </div>

        <button
          className="icon-btn"
          aria-label={t("action.logout")}
          onClick={() => {
            logout();
            navigate(`/${locale}/login`);
          }}
        >
          <IconLogout />
        </button>
      </div>
    </header>
  );
}
