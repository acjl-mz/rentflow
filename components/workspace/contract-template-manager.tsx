"use client";

import { useCallback, useEffect, useState } from "react";

type Template = { id: string; name: string; description: string | null; status: string; current_version: number | null; updated_at: string };
const dateFormat = new Intl.DateTimeFormat("pt-MZ", { dateStyle: "medium" });

export function ContractTemplateManager() {
  const [templates,setTemplates] = useState<Template[]>([]);
  const [name,setName] = useState("");
  const [description,setDescription] = useState("");
  const [selected,setSelected] = useState("");
  const [title,setTitle] = useState("");
  const [body,setBody] = useState("");
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");
  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/core/contract-templates",{cache:"no-store"});
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Falha ao carregar modelos.");
      setTemplates(payload.templates ?? []);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Falha ao carregar modelos."); }
  },[]);
  useEffect(()=>{void load();},[load]);
  async function create() {
    setBusy(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/core/contract-templates",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,description})});
      const payload=await response.json();
      if(!response.ok) throw new Error(payload.error || "Não foi possível criar modelo.");
      setName("");setDescription("");setSelected(payload.id);setNotice("Modelo criado. Adicione o conteúdo e publique a primeira versão.");await load();
    } catch(cause){setError(cause instanceof Error?cause.message:"Falha ao criar modelo.");}
    finally{setBusy(false);}
  }
  async function publish() {
    if(!selected)return;
    setBusy(true);setError("");setNotice("");
    try {
      const response=await fetch("/api/core/contract-templates/"+selected+"/publish",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({title,body})});
      const payload=await response.json();
      if(!response.ok) throw new Error(payload.error || "Não foi possível publicar modelo.");
      setNotice("Nova versão publicada e preservada no histórico imutável.");setTitle("");setBody("");await load();
    } catch(cause){setError(cause instanceof Error?cause.message:"Falha ao publicar modelo.");}
    finally{setBusy(false);}
  }
  return <section className="contract-template-workspace">
    <article className="workspace-card">
      <span className="workspace-card-kicker">MODELOS CONTRATUAIS</span>
      <h2>Modelos próprios do negócio</h2>
      <p>Crie modelos e publique revisões. O RentFlow não impõe cláusulas legais: o conteúdo é definido e validado pelo negócio.</p>
      {error && <p className="workspace-error" role="alert">{error}</p>}
      {notice && <p className="contract-success" role="status">{notice}</p>}
      <div className="template-create-grid">
        <label>Nome do modelo<input value={name} maxLength={120} onChange={e=>setName(e.target.value)} placeholder="Ex.: Contrato de aluguer standard"/></label>
        <label>Descrição (opcional)<input value={description} maxLength={1000} onChange={e=>setDescription(e.target.value)} placeholder="Finalidade do modelo"/></label>
        <button className="auth-submit" disabled={busy || name.trim().length<2} onClick={()=>void create()}>Criar modelo</button>
      </div>
      <div className="template-publish-grid">
        <label>Modelo<select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Seleccione um modelo</option>{templates.map(t=><option key={t.id} value={t.id}>{t.name} · {t.status==="active"?"Activo":"Rascunho"} · v{t.current_version??0}</option>)}</select></label>
        <label>Título da versão<input value={title} maxLength={180} onChange={e=>setTitle(e.target.value)} placeholder="Título documental"/></label>
        <label className="template-body-field">Conteúdo do modelo<textarea value={body} maxLength={30000} rows={7} onChange={e=>setBody(e.target.value)} placeholder="Introduza aqui o texto aprovado pelo seu negócio."/></label>
        <button className="secondary-button" disabled={busy || !selected || title.trim().length<2 || !body.trim()} onClick={()=>void publish()}>Publicar nova versão</button>
      </div>
    </article>
    <article className="workspace-card">
      <div className="contract-list-heading"><div><span className="workspace-card-kicker">HISTÓRICO</span><h2>{templates.length} modelo(s)</h2></div><button className="secondary-button" disabled={busy} onClick={()=>void load()}>Actualizar</button></div>
      {templates.length===0?<p>Não existem modelos configurados.</p>:<div className="table-wrap"><table><thead><tr><th>MODELO</th><th>ESTADO</th><th>VERSÃO ACTUAL</th><th>ACTUALIZADO</th></tr></thead><tbody>{templates.map(t=><tr key={t.id}><td><b>{t.name}</b><br/><small>{t.description??"—"}</small></td><td>{t.status==="active"?"Activo":t.status==="archived"?"Arquivado":"Rascunho"}</td><td>{t.current_version??"—"}</td><td>{dateFormat.format(new Date(t.updated_at))}</td></tr>)}</tbody></table></div>}
    </article>
  </section>;
}
