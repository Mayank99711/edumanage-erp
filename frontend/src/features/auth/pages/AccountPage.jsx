import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../../../app/providers/AuthContext";
import { Button } from "../../../components/ui/button";

export function AccountPage() {
  const { user, memberships, logout } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  async function signOut() {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch {
      setError("Unable to sign out. Please retry.");
    }
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-8">
      <h1 className="text-3xl font-bold">My account</h1>
      <p>{user.fullName}</p>
      <p>{user.email}</p>

      <h2 className="text-xl font-semibold">My institutions</h2>

      {memberships.length === 0 ? (
        <p>No active institution memberships.</p>
      ) : (
        memberships.map((item) => (
          <div key={item.id} className="rounded-xl border p-4">
            {item.institute.name}
          </div>
        ))
      )}

      {error && <p role="alert">{error}</p>}

      <Button onClick={signOut}>Sign out</Button>
    </main>
  );
}
