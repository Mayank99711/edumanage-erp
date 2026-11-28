import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

import { api } from "../../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [memberships, setMemberships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function refreshSession() {
    const { data } = await api.get("/auth/me");

    setUser(data.user);
    setMemberships(data.memberships || []);

    return data.user;
  }

  useEffect(() => {
    refreshSession()
      .catch((err) => {
        setUser(null);

        if (err.response?.status !== 401) {
          setError("Unable to verify your session.");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(credentials) {
    setError("");
    await api.post("/auth/login", credentials);
    return refreshSession();
  }

  async function register(details) {
    const { data } = await api.post("/auth/register", details);
    return data;
  }

  async function logout() {
    await api.post("/auth/logout");
    setUser(null);
    setMemberships([]);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        memberships,
        loading,
        error,
        login,
        register,
        logout,
        refreshSession
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("AuthProvider is required");
  }

  return context;
}
