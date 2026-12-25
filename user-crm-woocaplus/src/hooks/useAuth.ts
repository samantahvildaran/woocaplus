"use client";

import { useState, useEffect, useCallback } from "react";
import { auth } from "@/lib/auth";
import { getProfile } from "@/lib/auth-api";

export function useAuth() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const checkAuth = useCallback(async () => {
    try {
      const token = auth.getAccessToken();
      if (token) {
        const userData = await getProfile();
        setUser(userData);
        setIsAuthenticated(true);
        auth.setUser(userData);
      } else {
        setUser(null);
        setIsAuthenticated(false);
      }
    } catch (error) {
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const logout = () => {
    auth.logout();
    setUser(null);
    setIsAuthenticated(false);
  };

  return {
    user,
    loading,
    isAuthenticated,
    logout,
    checkAuth,
  };
}
