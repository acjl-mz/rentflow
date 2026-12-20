"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { getAuthCallbackUrl, getSafeNextPath } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "login" | "signup" | "forgot" | "reset";

const TITLES: Record<AuthMode, string> = {
  login: "Entre no seu RentFlow.",
  signup: "Crie a sua conta.",
  forgot: "Recupere o acesso.",
  reset: "Defina uma nova palavra-passe.",
};

const SUBMIT_LABELS: Record<AuthMode, string> = {
  login: "Entrar",
  signup: "Criar conta",
  forgot: "Enviar link",
  reset: "Actualizar palavra-passe",
};

function authMessage(message: string) {
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid login credentials")) return "Email ou palavra-passe incorrectos.";
  if (normalized.includes("email not confirmed")) return "Confirme o seu email antes de iniciar sessão.";
  if (normalized.includes("user already registered")) return "Este email já tem uma conta. Inicie sessão ou recupere a palavra-passe.";
  if (normalized.includes("password should be at least")) return "A palavra-passe não cumpre os requisitos mínimos.";
  if (normalized.includes("same password")) return "A nova palavra-passe deve ser diferente da anterior.";
  if (normalized.includes("expired") || normalized.includes("invalid")) return "O link expirou ou já não é válido. Solicite um novo link.";
  return "Não foi possível concluir a operação. Verifique os dados e tente novamente.";
}

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const search = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    const supabase = createClient();

    try {
      if (mode === "login") {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authError) throw authError;
        router.replace(getSafeNextPath(search.get("next")));
        router.refresh();
      } else if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: name.trim() },
            emailRedirectTo: getAuthCallbackUrl("/app", window.location.origin),
          },
        });
        if (authError) throw authError;
        if (data.session) {
          router.replace("/app");
          router.refresh();
        } else {
          setMessage("Conta criada. Verifique o seu email para confirmar o registo.");
        }
      } else if (mode === "forgot") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: getAuthCallbackUrl("/reset-password", window.location.origin),
        });
        if (authError) throw authError;
        setMessage("Se existir uma conta associada, receberá instruções de recuperação.");
      } else {
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) throw authError;
        setPassword("");
        setMessage("Palavra-passe actualizada. Já pode entrar.");
        window.setTimeout(() => {
          router.replace("/login");
          router.refresh();
        }, 900);
      }
    } catch (caught) {
      setError(authMessage(caught instanceof Error ? caught.message : ""));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <Link href="/" className="auth-brand">
          <span className="auth-mark">R</span>rentflow<span>.</span>
        </Link>
        <div className="auth-copy">
          <span className="auth-eyebrow">RENTFLOW CORE · MOÇAMBIQUE</span>
          <h1>{TITLES[mode]}</h1>
          <p>Frota, clientes, reservas e finanças reunidos numa plataforma integrada.</p>
        </div>
        <form className="auth-form" onSubmit={submit}>
          {mode === "signup" && (
            <label>Nome completo
              <input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={160} autoComplete="name" />
            </label>
          )}
          {mode !== "reset" && (
            <label>Email
              <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" />
            </label>
          )}
          {["login", "signup", "reset"].includes(mode) && (
            <label>Palavra-passe
              <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} />
            </label>
          )}
          {error && <p className="auth-error" role="alert">{error}</p>}
          {message && <p className="auth-success" role="status">{message}</p>}
          <button className="auth-submit" disabled={busy}>
            {busy ? "A processar…" : SUBMIT_LABELS[mode]}
          </button>
        </form>
        <div className="auth-links">
          {mode === "login" ? (
            <>
              <Link href="/forgot-password">Esqueceu-se da palavra-passe?</Link>
              <span>Não tem conta? <Link href="/signup">Criar conta</Link></span>
            </>
          ) : <Link href="/login">Voltar ao início de sessão</Link>}
        </div>
        <div className="auth-foot">
          <span>Moçambique · Africa/Maputo</span>
          <Link href="/preview">Conhecer o produto ↗</Link>
        </div>
      </section>
      <aside className="auth-aside">
        <span className="auth-eyebrow">GESTÃO DE ALUGUER, NUM SÓ LUGAR</span>
        <h2>Mais controlo.<br />Mais clareza.<br /><em>Mais negócio.</em></h2>
        <p>Uma base integrada para profissionalizar a gestão do seu negócio de aluguer.</p>
        <span className="auth-aside-bottom">BUSINESS WEB · BUSINESS APP · CUSTOMER APP</span>
      </aside>
    </main>
  );
}
