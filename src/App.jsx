import { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase.js";
import "./style.css";

const SELECT =
  "id, created_at, numero_seriale, data_acquisto, prezzo_pagato, note, foto_verificata, anniversario_10, foto_fronte_uri, foto_retro_uri," +
  "emissioni(soggetto, anno, codice, colore, foto_url, foto_retro_url, foto_approvata, issuer_country)," +
  "luogo:punti_vendita!collezione_luogo_acquisto_id_fkey(nome, citta, paese)";

const eur = (n) =>
  new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(n);

const dataIt = (d) =>
  new Date(d + "T00:00:00").toLocaleDateString("it-IT", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

function Logo({ size = 44 }) {
  return (
    <div className="logo" style={{ width: size, height: size, fontSize: size * 0.52 }}>
      €
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function sendCode(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false },
    });
    setBusy(false);
    if (error) setError("Non riesco a inviare il codice. Controlla l'email e riprova.");
    else setSent(true);
  }

  async function verify(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: code.trim(),
      type: "email",
    });
    setBusy(false);
    if (error) setError("Codice non valido o scaduto.");
  }

  return (
    <main className="login">
      <Logo size={62} />
      <h1>0 Euro Souvenir</h1>
      <p className="sub">La tua collezione di banconote souvenir, anche dal browser.</p>

      {!sent ? (
        <form onSubmit={sendCode} className="form">
          <label htmlFor="email">Email dell'account</label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            placeholder="nome@esempio.it"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button className="btn primary" disabled={busy}>
            {busy ? "Invio…" : "Ricevi il codice"}
          </button>
        </form>
      ) : (
        <form onSubmit={verify} className="form">
          <label htmlFor="code">Codice ricevuto via email</label>
          <input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            maxLength={8}
            placeholder="123456"
            className="code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button className="btn primary" disabled={busy}>
            {busy ? "Verifica…" : "Entra"}
          </button>
          <button type="button" className="link" onClick={() => { setSent(false); setCode(""); }}>
            Usa un'altra email
          </button>
        </form>
      )}
      {error && <p className="error">{error}</p>}
      <p className="legal">Usa lo stesso account dell'app. Nessuna password da ricordare.</p>
    </main>
  );
}

function Banconota({ r }) {
  const [retro, setRetro] = useState(false);
  const e = r.emissioni || {};
  const front = e.foto_approvata && e.foto_url ? e.foto_url : null;
  const back = e.foto_approvata && e.foto_retro_url ? e.foto_retro_url : null;
  const img = retro && back ? back : front;
  const luogo = r.luogo ? [r.luogo.nome, r.luogo.paese].filter(Boolean).join(" · ") : null;

  return (
    <article className="card">
      <div
        className={"thumb" + (back ? " flip" : "")}
        onClick={() => back && setRetro(!retro)}
        title={back ? "Tocca per girare la banconota" : undefined}
      >
        {img ? <img src={img} alt={e.soggetto} loading="lazy" /> : <span>€</span>}
      </div>
      <div className="body">
        <h3>{e.soggetto || "Banconota"}</h3>
        <div className="mono">
          {[e.anno, e.codice].filter(Boolean).join(" · ")}
        </div>
        <div className="badges">
          <span className={"chip " + (e.colore === "verde" ? "verde" : "")}>
            {e.colore === "verde" ? "Verde" : "Viola"}
          </span>
          {r.anniversario_10 && <span className="chip">10 anni</span>}
          {r.foto_verificata && <span className="chip ok">Foto verificata</span>}
        </div>
        <dl>
          {luogo && (<><dt>Dove</dt><dd>{luogo}</dd></>)}
          {r.data_acquisto && (<><dt>Quando</dt><dd>{dataIt(r.data_acquisto)}</dd></>)}
          {r.prezzo_pagato != null && (<><dt>Pagata</dt><dd>{eur(r.prezzo_pagato)}</dd></>)}
          {r.numero_seriale && (<><dt>Seriale</dt><dd className="mono">{r.numero_seriale}</dd></>)}
        </dl>
        {r.note && <p className="note">{r.note}</p>}
      </div>
    </article>
  );
}

function Collezione({ session }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let vivo = true;
    supabase
      .from("collezione")
      .select(SELECT)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!vivo) return;
        if (error) setError("Non riesco a caricare la collezione.");
        else setRows(data);
      });
    return () => { vivo = false; };
  }, [session.user.id]);

  const stats = useMemo(() => {
    if (!rows) return null;
    const luoghi = new Set(rows.map((r) => r.luogo?.nome).filter(Boolean));
    const spesa = rows.reduce((s, r) => s + (Number(r.prezzo_pagato) || 0), 0);
    return { n: rows.length, luoghi: luoghi.size, spesa };
  }, [rows]);

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <Logo />
          <div>
            <h1>La mia collezione</h1>
            <span className="who">{session.user.email}</span>
          </div>
        </div>
        <button className="exit" onClick={() => supabase.auth.signOut()}>Esci</button>
      </header>

      {error && <p className="error">{error}</p>}
      {!rows && !error && <p className="muted">Caricamento…</p>}

      {stats && (
        <section className="stats">
          <div><b>{stats.n}</b><span>Banconote</span></div>
          <div><b>{stats.luoghi}</b><span>Luoghi</span></div>
          <div><b>{stats.spesa ? eur(stats.spesa) : "—"}</b><span>Spesa</span></div>
        </section>
      )}

      {rows && rows.length === 0 && (
        <p className="muted">Nessuna banconota ancora. Aggiungile dall'app.</p>
      )}

      <section className="list">
        {rows?.map((r) => <Banconota key={r.id} r={r} />)}
      </section>

      <footer className="foot">
        Prezzi, date e note sono visibili solo a te.
      </footer>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) return null;
  return session ? <Collezione session={session} /> : <Login />;
}
