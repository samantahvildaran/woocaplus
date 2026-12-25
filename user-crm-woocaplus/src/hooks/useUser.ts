// hooks/useUser.ts
"use client";

import { useEffect, useState } from "react";

export interface User {
  name: string;
  mobile: string;
  isAdmin: boolean;
}

export function useUser() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const name = document.cookie
      .split("; ")
      .find((row) => row.startsWith("user_name="))
      ?.split("=")[1];
    const mobile = document.cookie
      .split("; ")
      .find((row) => row.startsWith("user_mobile="))
      ?.split("=")[1];
    const isAdmin =
      document.cookie
        .split("; ")
        .find((row) => row.startsWith("is_admin="))
        ?.split("=")[1] === "1";

    if (name && mobile) {
      setUser({
        name: decodeURIComponent(name),
        mobile: decodeURIComponent(mobile),
        isAdmin: isAdmin || false,
      });
    }
  }, []);

  return user;
}
