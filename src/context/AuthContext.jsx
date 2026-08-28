import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user_info") || "null");
    } catch {
      return null;
    }
  });

  const [isAgeVerified, setIsAgeVerified] = useState(
    () => localStorage.getItem("age_verified_18") === "true"
  );
  const [gender, setGender] = useState(
    () => localStorage.getItem("user_gender") || ""
  );
  const [chatMode, setChatMode] = useState(
    () => localStorage.getItem("chat_mode") || "text"
  );

  // Validate session against server on startup
  useEffect(() => {
    const checkMe = async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = await res.json();
          if (data.user) {
            setUser(data.user);
            localStorage.setItem("user_info", JSON.stringify(data.user));
            localStorage.setItem("user_name", data.user.username);
            if (data.user.gender) {
              setGender(data.user.gender);
              localStorage.setItem("user_gender", data.user.gender);
            }
          }
        }
      } catch (e) {
        // Offline or guest mode
      }
    };
    checkMe();
  }, []);

  const saveGender = useCallback((newGender) => {
    setGender(newGender);
    localStorage.setItem("user_gender", newGender);
  }, []);

  const saveMode = useCallback((newMode) => {
    setChatMode(newMode);
    localStorage.setItem("chat_mode", newMode);
  }, []);

  const verifyAge = useCallback(() => {
    setIsAgeVerified(true);
    localStorage.setItem("age_verified_18", "true");
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Login failed.");

    if (data.user) {
      setUser(data.user);
      localStorage.setItem("user_info", JSON.stringify(data.user));
      localStorage.setItem("user_name", data.user.username);
      if (data.user.gender) saveGender(data.user.gender);
    }
    return data;
  }, [saveGender]);

  const register = useCallback(async (username, email, password, userGender) => {
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, password, gender: userGender })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Registration failed.");
    return data;
  }, []);

  const verifyOtp = useCallback(async (email, otpCode) => {
    const res = await fetch("/api/auth/verify-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, otpCode })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Verification failed.");

    if (data.user) {
      setUser(data.user);
      localStorage.setItem("user_info", JSON.stringify(data.user));
      localStorage.setItem("user_name", data.user.username);
      if (data.user.gender) saveGender(data.user.gender);
    }
    return data;
  }, [saveGender]);

  const resendOtp = useCallback(async (email) => {
    const res = await fetch("/api/auth/resend-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to resend code.");
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch (e) {}
    setUser(null);
    localStorage.removeItem("user_info");
    localStorage.removeItem("user_name");
    localStorage.removeItem("user_gender");
    setGender("");
  }, []);

  const [genderFilter, setGenderFilter] = useState(
    () => localStorage.getItem("gender_filter") || "Any"
  );

  const [interests, setInterests] = useState(() => {
    try { return JSON.parse(localStorage.getItem("user_interests") || "[]"); }
    catch { return []; }
  });

  const saveGenderFilter = useCallback((filter) => {
    setGenderFilter(filter);
    localStorage.setItem("gender_filter", filter);
  }, []);

  const saveInterests = useCallback((newInterests) => {
    setInterests(newInterests);
    localStorage.setItem("user_interests", JSON.stringify(newInterests));
  }, []);

  // Alias: Hero uses saveChatMode, legacy code uses saveMode — expose both
  const saveChatMode = useCallback((newMode) => {
    setChatMode(newMode);
    localStorage.setItem("chat_mode", newMode);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAgeVerified,
        gender,
        genderFilter,
        chatMode,
        interests,
        saveGender,
        saveMode,
        saveChatMode,
        saveGenderFilter,
        saveInterests,
        verifyAge,
        login,
        register,
        verifyOtp,
        resendOtp,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
