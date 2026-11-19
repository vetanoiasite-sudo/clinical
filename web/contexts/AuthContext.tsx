"use client";

import { createContext, useContext, useState, useCallback } from "react";
import type { Role } from "@/lib/types";
import { ALL_ROLES, PANEL_ROLES, rolesFromList } from "@/lib/types";
import { AUTH_COOKIE } from "@/lib/auth";
import { apiRaw } from "@/lib/api/client";

export interface User {
  name: string;
  email: string;
  role: Role;
  token: string;
  companyName: string;
  /** The AES-encrypted user id the login returns — several CoreApi write
   *  endpoints take it as `CreatedBy` and decrypt it server-side. */
  userId?: string;
}

interface AuthCtx {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string, companyName: string) => Promise<User>;
  logout: () => void;
}

interface LoginResponse {
  Data: string; // UserToken
  UserID?: string;
  Name?: string;
  UserName?: string;
  RoleList?: { RoleID: number; RoleName: string }[];
}

/** Map the account's roles to one app Role. See lib/types.ts's header comment:
 *  this role model is this project's own PROVISIONAL proposal, not something
 *  ported from the old app (which had none for this module). Any signed-in
 *  account whose RoleList doesn't contain one of these names still gets in as
 *  a read-only viewer, never blocked outright. */
function roleFromList(list: { RoleName?: string }[] | undefined): Role | null {
  if (!list || list.length === 0) return null;
  const roles = rolesFromList(list);
  if (roles.length === 0) {
    console.warn(
      "[auth] no known clinical role in this account's RoleList — falling back to `reader`.\n" +
        `Backend sent: ${JSON.stringify(list.map((r) => r.RoleName))}\n` +
        `Expected one of: ${JSON.stringify(ALL_ROLES)}`,
    );
  }
  return roles[0] ?? "reader";
}

function canUseDashboard(role: Role): boolean {
  return PANEL_ROLES.includes(role);
}

const Ctx = createContext<AuthCtx | null>(null);

const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function readUserCookie(): User | null {
  if (typeof document === "undefined") return null;
  const raw = document.cookie.split("; ").find((c) => c.startsWith(`${AUTH_COOKIE}=`));
  if (!raw) return null;
  try {
    const user = JSON.parse(decodeURIComponent(raw.slice(AUTH_COOKIE.length + 1))) as User;
    return canUseDashboard(user.role) ? user : null;
  } catch {
    return null;
  }
}

function writeCookie(user: User | null) {
  if (typeof document === "undefined") return;
  if (user) {
    const value = encodeURIComponent(JSON.stringify(user));
    document.cookie = `${AUTH_COOKIE}=${value}; path=/; max-age=${MAX_AGE}; samesite=lax`;
  } else {
    document.cookie = `${AUTH_COOKIE}=; path=/; max-age=0; samesite=lax`;
  }
}

export function AuthProvider({
  initialUser = null,
  children,
}: {
  initialUser?: User | null;
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(() => initialUser ?? readUserCookie());

  const persist = useCallback((u: User | null) => {
    setUser(u);
    writeCookie(u);
  }, []);

  const login = useCallback(
    async (email: string, password: string, companyName: string) => {
      const resp = await apiRaw<string>("POST", "/User/Login", {
        auth: false,
        body: { Email: email, Password: password, CompanyName: companyName },
      });
      const lr = resp as unknown as LoginResponse;
      const role = roleFromList(lr.RoleList ?? []);
      if (!role) throw new Error("noPerms");
      const u: User = {
        name: lr.Name?.trim() || lr.UserName?.trim() || email,
        email,
        role,
        token: lr.Data,
        companyName,
        userId: lr.UserID,
      };
      persist(u);
      return u;
    },
    [persist]
  );

  const logout = useCallback(() => persist(null), [persist]);

  return <Ctx.Provider value={{ user, ready: true, login, logout }}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
