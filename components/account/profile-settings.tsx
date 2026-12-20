"use client";

import { useState, type FormEvent } from "react";

export function ProfileSettings({
  email,
  initialName,
  initialPhone,
}: {
  email: string;
  initialName: string;
  initialPhone: string;
}) {
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/core/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: name.trim(), phone: phone.trim() || null }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Não foi possível actualizar o perfil.");
      setName(payload.profile.full_name ?? "");
      setPhone(payload.profile.phone ?? "");
      setSuccess("Perfil actualizado com sucesso.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Erro de comunicação.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="workspace-card profile-settings">
      <span className="workspace-card-kicker">DADOS PESSOAIS</span>
      <h2>Informação da conta</h2>
      <form className="business-form" onSubmit={save}>
        <label>Email de acesso
          <input value={email} disabled readOnly type="email" />
        </label>
        <label>Nome completo
          <input value={name} onChange={(event) => setName(event.target.value)}
            required minLength={2} maxLength={160} autoComplete="name" />
        </label>
        <label>Telefone
          <input value={phone} onChange={(event) => setPhone(event.target.value)}
            maxLength={30} autoComplete="tel" placeholder="+258 ..." />
        </label>
        {error && <p className="workspace-error" role="alert">{error}</p>}
        {success && <p className="auth-success" role="status">{success}</p>}
        <button className="auth-submit" disabled={busy || name.trim().length < 2}>
          {busy ? "A guardar…" : "Guardar alterações"}
        </button>
      </form>
    </section>
  );
}
