import { useEffect, useState } from "react";
import { supabase } from "./supabase.js";

export default function App() {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [error, setError] = useState("");
  const [collezione, setCollezione] = useState([]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    // Le policy RLS restituiscono solo le righe dell'utente loggato.
    supabase
      .from("collezione")
      .select("*")
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setCollezione(data ?? []);
      });
  }, [session]);

  async function inviaCodice(e) {
    e.preventDefault();
    setError("");
    // Nessun redirect: l'utente riceve un codice a 6 cifre da inserire qui.
    const { error } = await supabase.auth.signInWithOtp({ email });
    if (error) setError(error.message);
    else setCodeSent(true);
  }

  async function verificaCodice(e) {
    e.preventDefault();
    setError("");
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
    if (error) setError(error.message);
  }

  if (!session) {
    return (
      <main style={{ maxWidth: 420, margin: "40px auto", fontFamily: "system-ui" }}>
        <h1>Accedi</h1>
        {!codeSent ? (
          <form onSubmit={inviaCodice}>
            <input
              type="email"
              placeholder="La tua email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{ width: "100%", padding: 10 }}
            />
            <button type="submit" style={{ marginTop: 12, padding: 10 }}>Invia codice</button>
          </form>
        ) : (
          <form onSubmit={verificaCodice}>
            <p>Ti abbiamo inviato un codice a 6 cifre a {email}.</p>
            <input
              inputMode="numeric"
              placeholder="Codice a 6 cifre"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              style={{ width: "100%", padding: 10 }}
            />
            <button type="submit" style={{ marginTop: 12, padding: 10 }}>Entra</button>
          </form>
        )}
        {error && <p style={{ color: "crimson" }}>{error}</p>}
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 720, margin: "40px auto", fontFamily: "system-ui" }}>
      <header style={{ display: "flex", justifyContent: "space-between" }}>
        <h1>La mia collezione</h1>
        <button onClick={() => supabase.auth.signOut()}>Esci</button>
      </header>
      {error && <p style={{ color: "crimson" }}>{error}</p>}
      {collezione.length === 0 ? (
        <p>Nessuna banconota ancora.</p>
      ) : (
        <ul>
          {collezione.map((r) => (
            <li key={r.id ?? JSON.stringify(r)}>
              <pre style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(r, null, 2)}</pre>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
