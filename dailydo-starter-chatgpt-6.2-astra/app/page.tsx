"use client";

import { FormEvent, useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

type Task = {
  id: number;
  title: string;
  completed: boolean;
  created_at: string;
};

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignup, setIsSignup] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTask, setNewTask] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [suggestions, setSuggestions] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (!nextSession) setTasks([]);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user) loadTasks();
  }, [user]);

  async function loadTasks() {
    const { data, error } = await supabase
      .from("tasks").select("*").order("created_at", { ascending: false });
    if (error) setError(error.message);
    else setTasks((data ?? []) as Task[]);
  }

  async function handleAuth(event: FormEvent) {
    event.preventDefault();
    setError(""); setMessage(""); setBusy(true);
    const result = isSignup
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    if (result.error) setError(result.error.message);
    else if (isSignup && !result.data.session) {
      setMessage("Account created! Check your email to confirm your account, then come back and log in.");
    } else {
      setMessage(isSignup ? "Your account is ready!" : "");
    }
    setBusy(false);
  }

  async function addTask(event: FormEvent) {
    event.preventDefault();
    if (!newTask.trim() || !user) return;
    setBusy(true); setError("");
    const { error } = await supabase.from("tasks").insert({
      title: newTask.trim(), user_id: user.id
    });
    if (error) setError(error.message);
    else { setNewTask(""); await loadTasks(); }
    setBusy(false);
  }

  async function toggleTask(task: Task) {
    const { error } = await supabase.from("tasks")
      .update({ completed: !task.completed }).eq("id", task.id);
    if (error) setError(error.message);
    else await loadTasks();
  }

  async function deleteTask(id: number) {
    const { error } = await supabase.from("tasks").delete().eq("id", id);
    if (error) setError(error.message);
    else await loadTasks();
  }

  async function getSuggestions() {
    if (!session) return;
    setBusy(true); setError(""); setSuggestions("");
    try {
      const response = await fetch("/api/suggest", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`
        },
        body: JSON.stringify({
          tasks: tasks.filter(t => !t.completed).map(t => t.title)
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not get suggestions.");
      setSuggestions(data.suggestions);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
    setBusy(false);
  }

  if (loading) return <main className="page"><div className="shell">Loading DailyDo…</div></main>;

  if (!user) return (
    <main className="page">
      <div className="auth panel">
        <div className="brand">daily<span>do</span> ✦</div>
        <h1>{isSignup ? "Create your account" : "Welcome back"}</h1>
        <p className="small-muted">A little more focus. A lot less overwhelm.</p>
        <form onSubmit={handleAuth}>
          <div className="field">
            <label>Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@example.com" />
          </div>
          <div className="field">
            <label>Password (at least 6 characters)</label>
            <input type="password" minLength={6} value={password} onChange={e => setPassword(e.target.value)} required placeholder="Your password" />
          </div>
          <button className="btn full" disabled={busy}>{busy ? "Please wait…" : isSignup ? "Create account" : "Log in"}</button>
        </form>
        {error && <p className="error">{error}</p>}
        {message && <p className="success">{message}</p>}
        <p className="small-muted" style={{textAlign:"center", marginTop:20}}>
          {isSignup ? "Already have an account?" : "New to DailyDo?"}{" "}
          <button className="btn ghost" onClick={() => {setIsSignup(!isSignup); setError(""); setMessage("");}}>
            {isSignup ? "Log in" : "Sign up"}
          </button>
        </p>
      </div>
    </main>
  );

  const remaining = tasks.filter(t => !t.completed).length;

  return (
    <main className="page">
      <div className="shell">
        <header className="top">
          <div className="brand">daily<span>do</span> ✦</div>
          <button className="btn ghost" onClick={() => supabase.auth.signOut()}>Log out</button>
        </header>
        <section className="panel">
          <p className="small-muted">YOUR PERSONAL SPACE</p>
          <h1>Make today count.</h1>
          <p className="small-muted">{user.email} · {remaining} task{remaining === 1 ? "" : "s"} left to do</p>

          <div className="section">
            <h2>My tasks</h2>
            <form className="row mobile-stack" onSubmit={addTask}>
              <input value={newTask} onChange={e => setNewTask(e.target.value)} placeholder="What do you need to get done?" aria-label="New task" />
              <button className="btn" disabled={busy || !newTask.trim()}>Add task</button>
            </form>
            <div style={{marginTop:12}}>
              {tasks.length === 0 ? <p className="small-muted">No tasks yet. Add one above to get started.</p> :
                tasks.map(task => (
                  <div className="task" key={task.id}>
                    <input type="checkbox" checked={task.completed} onChange={() => toggleTask(task)} aria-label={`Mark ${task.title} complete`} />
                    <span className={`task-title ${task.completed ? "done" : ""}`}>{task.title}</span>
                    <button className="btn ghost danger" onClick={() => deleteTask(task.id)}>Delete</button>
                  </div>
                ))
              }
            </div>
          </div>

          <div className="ai">
            <h2>✦ Need a little inspiration?</h2>
            <p className="small-muted">Ask AI to suggest a few useful things to do today, based on your unfinished tasks.</p>
            <button className="btn secondary" onClick={getSuggestions} disabled={busy}>
              {busy ? "Thinking…" : "Suggest things to do today"}
            </button>
            {suggestions && <p>{suggestions}</p>}
          </div>
          {error && <p className="error">{error}</p>}
        </section>
        <p className="small-muted" style={{textAlign:"center", marginTop:18}}>One step at a time. You've got this.</p>
      </div>
    </main>
  );
}
