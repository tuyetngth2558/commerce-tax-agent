import { useEffect, useMemo, useState } from "react";

const AUTH_KEY = "scaify_auth_session";
const LOGIN_API_URL = window.SCAIFY_LOGIN_API || "/api/v1/auth/login";
const ROLE_PRIORITY = { guest: 0, viewer: 1, analyst: 2, manager: 3, admin: 4 };

const normalizeRole = (role) => String(role || "guest").toLowerCase();

const decodeJwtExp = (token) => {
  try {
    const payload = JSON.parse(atob((token || "").split(".")[1] || ""));
    return payload.exp ? Number(payload.exp) * 1000 : null;
  } catch {
    return null;
  }
};

const extractSessionFromResponse = (data, fallbackEmail) => {
  const token = data?.access_token || data?.token || data?.jwt || data?.data?.access_token || data?.data?.token;
  if (!token) return null;
  const user = data?.user || data?.data?.user || { email: fallbackEmail, role: data?.role || data?.data?.role || "viewer" };
  const expireAt = data?.expires_at || data?.data?.expires_at || decodeJwtExp(token);
  return {
    token,
    refreshToken: data?.refresh_token || data?.data?.refresh_token || null,
    user,
    role: normalizeRole(user?.role || data?.role || "viewer"),
    expireAt,
    createdAt: new Date().toISOString()
  };
};

const createDemoSession = (email) => {
  const token = `demo.${btoa(JSON.stringify({ role: "admin", email })).replace(/=+$/, "")}.token`;
  return {
    token,
    refreshToken: null,
    user: { email, role: "admin" },
    role: "admin",
    expireAt: Date.now() + 1000 * 60 * 60 * 8,
    createdAt: new Date().toISOString(),
    isDemo: true
  };
};

export default function useAuthSession() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem(AUTH_KEY);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.expireAt && Date.now() > parsed.expireAt) {
        sessionStorage.removeItem(AUTH_KEY);
        return;
      }
      setSession(parsed);
    } catch {
      sessionStorage.removeItem(AUTH_KEY);
    }
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      let response;
      let data = {};
      try {
        response = await fetch(LOGIN_API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password })
        });
        data = await response.json().catch(() => ({}));
      } catch {
        response = null;
      }

      // Fallback for local demo when backend auth API is unavailable.
      if ((!response || response.status === 404) && email === "admin@scaify.vn" && password === "123456") {
        const demoSession = createDemoSession(email);
        sessionStorage.setItem(AUTH_KEY, JSON.stringify(demoSession));
        setSession(demoSession);
        return demoSession;
      }

      if (!response || !response.ok) {
        throw new Error(data?.message || data?.error_message || "Đăng nhập thất bại.");
      }
      const nextSession = extractSessionFromResponse(data, email);
      if (!nextSession) throw new Error("API login không trả về access token hợp lệ.");
      sessionStorage.setItem(AUTH_KEY, JSON.stringify(nextSession));
      setSession(nextSession);
      return nextSession;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    sessionStorage.removeItem(AUTH_KEY);
    setSession(null);
  };

  const hasRoleAccess = (requiredRoles = []) => {
    if (!requiredRoles.length) return true;
    const current = ROLE_PRIORITY[normalizeRole(session?.role)] || 0;
    return requiredRoles.some((role) => current >= (ROLE_PRIORITY[normalizeRole(role)] || 0));
  };

  return useMemo(
    () => ({
      session,
      isAuthed: Boolean(session?.token),
      role: normalizeRole(session?.role),
      loading,
      login,
      logout,
      hasRoleAccess
    }),
    [session, loading]
  );
}
