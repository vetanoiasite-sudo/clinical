"use client";

import Logo from "@/components/ui/Logo";
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useLocale } from "@/contexts/LocaleContext";
import { can, type Permission } from "@/lib/types";
import { useAuth } from "@/contexts/AuthContext";
import { IconX, IconChevronDown } from "@/components/ui/Icons";

/* Icon set reproduced inline (not through the generic Icons.tsx set) so the
   glyphs match the canvas pixel-for-pixel. The canvas's own sidebar only
   ever shows 5 items (Dashboard/Schedule/Reservations/Treasury/Rooms,
   identical across all 7 .dc.html screens) — it was never updated after
   Tickets Dashboard, Reports, and External Schedule were designed as their
   own screens, so those three had no way to be reached from the nav at all
   (confirmed: they were only reachable by typing the URL directly). Fixed
   here by nesting Tickets Dashboard + Reports under Reservations (matching
   the real app's "Clinic Admin" grouping from
   docs/DEEP_DIVE_ROLES_PERMISSIONS.md §1 — gated the same way, via
   view.adminScreens) and giving External Schedule its own top-level item
   (the real app never gates it either).
 *
 * 2026-11-12: the "Dashboard" item (the 18-card hospital-module hub) had
 * been removed from here — the real app's dashboard_clinic_screen.dart is
 * confirmed to be an unfinished, inert scaffold (no API, no role gating, no
 * tap navigation, empty card bodies) — but the user asked for it back as a
 * visible nav item, so it's relinked. Still not the default landing route
 * (that's Doctors Schedule) and still ungated, matching the real app. */
function NavIconDashboard() {
  return (<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="2.5" y="2.5" width="6.5" height="6.5" rx="1.3" stroke="currentColor" strokeWidth="1.6" /><rect x="11" y="2.5" width="6.5" height="6.5" rx="1.3" stroke="currentColor" strokeWidth="1.6" /><rect x="2.5" y="11" width="6.5" height="6.5" rx="1.3" stroke="currentColor" strokeWidth="1.6" /><rect x="11" y="11" width="6.5" height="6.5" rx="1.3" stroke="currentColor" strokeWidth="1.6" /></svg>);
}
function NavIconSchedule() {
  return (<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="2.5" y="3.5" width="15" height="14" rx="2" stroke="currentColor" strokeWidth="1.6" /><line x1="2.5" y1="7.5" x2="17.5" y2="7.5" stroke="currentColor" strokeWidth="1.6" /><line x1="6" y1="2" x2="6" y2="5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><line x1="14" y1="2" x2="14" y2="5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>);
}
function NavIconReservations() {
  return (<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="4" y="3" width="12" height="15" rx="2" stroke="currentColor" strokeWidth="1.6" /><line x1="7" y1="8" x2="13" y2="8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><line x1="7" y1="11.5" x2="13" y2="11.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><line x1="7" y1="15" x2="11" y2="15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>);
}
function NavIconTreasury() {
  return (<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="2.5" y="5.5" width="15" height="11" rx="2" stroke="currentColor" strokeWidth="1.6" /><path d="M2.5 8.5h11a2.5 2.5 0 0 1 2.5 2.5" stroke="currentColor" strokeWidth="1.6" fill="none" /><circle cx="14" cy="11" r="1.3" fill="currentColor" /></svg>);
}
function NavIconRooms() {
  return (<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="5" y="2.5" width="10" height="15" rx="1.5" stroke="currentColor" strokeWidth="1.6" /><circle cx="12" cy="10" r="1" fill="currentColor" /></svg>);
}
function NavIconPatients() {
  return (<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="6.5" r="3" stroke="currentColor" strokeWidth="1.6" /><path d="M3.5 17c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>);
}
function NavIconExternal() {
  return (<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="2.5" y="4" width="15" height="13" rx="2" stroke="currentColor" strokeWidth="1.6" /><line x1="2.5" y1="7.5" x2="17.5" y2="7.5" stroke="currentColor" strokeWidth="1.6" /><line x1="6" y1="10.5" x2="9" y2="10.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><line x1="6" y1="13.5" x2="11" y2="13.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>);
}
function NavIconTickets() {
  return (<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M2.5 7.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v1.2a1.3 1.3 0 0 0 0 2.6v1.2a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-1.2a1.3 1.3 0 0 0 0-2.6V7.5Z" stroke="currentColor" strokeWidth="1.6" /></svg>);
}
function NavIconReports() {
  return (<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="3" y="2.5" width="14" height="15" rx="2" stroke="currentColor" strokeWidth="1.6" /><line x1="6.5" y1="7" x2="13.5" y2="7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><line x1="6.5" y1="10.5" x2="13.5" y2="10.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><line x1="6.5" y1="14" x2="10.5" y2="14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>);
}
function NavIconEarnings() {
  return (<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M10 2.5v15M14.5 5.8c0-1.3-1.6-2.3-4.5-2.3s-4.5 1-4.5 2.3 1.6 2 4.5 2.3c2.9.3 4.5 1 4.5 2.3S12.9 12.7 10 12.7s-4.5-1-4.5-2.3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>);
}
function NavIconSettings() {
  return (<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="2.4" stroke="currentColor" strokeWidth="1.6" /><path d="M10 2.8v2M10 15.2v2M17.2 10h-2M4.8 10h-2M14.9 5.1l-1.4 1.4M6.5 13.5l-1.4 1.4M14.9 14.9l-1.4-1.4M6.5 6.5 5.1 5.1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>);
}

interface NavLink {
  href: string;
  labelKey: string;
  icon: React.ComponentType;
  perm?: Permission;
}

export default function Sidebar({ open = false, onClose }: { open?: boolean; onClose?: () => void }) {
  const { t, locale } = useLocale();
  const { user } = useAuth();
  const pathname = useLocation().pathname;
  const [groupOpen, setGroupOpen] = useState(true);

  const p = (path: string) => `/${locale}${path}`;
  const isActive = (href: string) => pathname === p(href) || pathname.startsWith(p(href) + "/");

  const main: NavLink[] = [
    { href: "/dashboard", labelKey: "nav.dashboard", icon: NavIconDashboard },
    { href: "/doctor-schedule", labelKey: "nav.doctorSchedule", icon: NavIconSchedule, perm: "manage.schedule" },
    { href: "/treasury", labelKey: "nav.treasury", icon: NavIconTreasury, perm: "manage.treasury" },
    { href: "/rooms", labelKey: "nav.rooms", icon: NavIconRooms, perm: "manage.schedule" },
    { href: "/patients", labelKey: "nav.patients", icon: NavIconPatients, perm: "register.patients" },
    { href: "/external-schedule", labelKey: "nav.externalSchedule", icon: NavIconExternal },
    { href: "/settings", labelKey: "nav.settings", icon: NavIconSettings, perm: "manage.schedule" },
  ];

  // The real app's "Clinic Admin" group (docs/DEEP_DIVE_ROLES_PERMISSIONS.md
  // §1) — gated by view.adminScreens here instead of the old hardcoded
  // userId=="1" check.
  const group: NavLink[] = [
    { href: "/clinic-reservation", labelKey: "nav.clinicReservation", icon: NavIconReservations },
    { href: "/tickets-dashboard", labelKey: "nav.ticketsDashboard", icon: NavIconTickets },
    { href: "/doctor-earnings", labelKey: "nav.doctorEarnings", icon: NavIconEarnings },
    { href: "/reports", labelKey: "nav.reports", icon: NavIconReports },
  ];
  const showGroup = can(user?.role, "view.adminScreens");

  return (
    <aside className={`sidebar${open ? " open" : ""}`} aria-label={t("appName")}>
      <div className="sidebar-brand">
        <span dir="ltr" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="wordmark brand-font" style={{ fontSize: 18, fontWeight: 700 }}>{t("appName")}</span>
          <Logo size={28} />
        </span>
        <button className="icon-btn sidebar-close" aria-label={t("action.close")} onClick={onClose}>
          <IconX />
        </button>
      </div>

      <nav className="sidebar-nav">
        {showGroup && (
          <>
            <button
              className="nav-item" style={{ justifyContent: "space-between", background: "transparent", width: "100%", border: "none", cursor: "pointer" }}
              onClick={() => setGroupOpen((v) => !v)} aria-expanded={groupOpen}
            >
              <span className="row" style={{ gap: 12 }}>
                <NavIconReservations /><span>{t("nav.adminGroup")}</span>
              </span>
              <IconChevronDown style={{ width: 14, height: 14, transform: groupOpen ? "none" : "rotate(-90deg)", transition: "transform .15s" }} />
            </button>
            {groupOpen && (
              <div className="nav-sub">
                {group.map((l) => {
                  const Icon = l.icon;
                  const active = isActive(l.href);
                  return (
                    <Link key={l.href} to={p(l.href)} className={`nav-item${active ? " active" : ""}`} aria-current={active ? "page" : undefined} onClick={onClose}>
                      <Icon /><span>{t(l.labelKey)}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </>
        )}

        {main
          .filter((l) => !l.perm || can(user?.role, l.perm))
          .map((l) => {
            const Icon = l.icon;
            const active = isActive(l.href);
            return (
              <Link key={l.href} to={p(l.href)} className={`nav-item${active ? " active" : ""}`} aria-current={active ? "page" : undefined} onClick={onClose}>
                <Icon /><span>{t(l.labelKey)}</span>
              </Link>
            );
          })}
      </nav>
    </aside>
  );
}
