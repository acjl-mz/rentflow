"use client";
import {useEffect,useState} from "react";
type Result={status:"valid"|"revoked"|"not_found";certificate_code?:string;issued_at?:string;document_fingerprint?:string;notice:string};
export function VerificationResult({token}:{token:string}){
 const [result,setResult]=useState<Result|null>(null);
 useEffect(()=>{fetch("/api/verify/"+token,{cache:"no-store"}).then(async r=>{const p=await r.json();setResult(p)}).catch(()=>setResult({status:"not_found",notice:"Não foi possível verificar este certificado."}));},[token]);
 return <article className="workspace-card"><span className="auth-eyebrow">RENTFLOW · VERIFICAÇÃO</span><h1>Verificação de certificado</h1>{!result?<p>A verificar registo…</p>:<><h2>{result.status==="valid"?"Registo RentFlow válido":result.status==="revoked"?"Certificado revogado":"Certificado não encontrado"}</h2>{result.certificate_code&&<p>Referência: <b>{result.certificate_code}</b></p>}{result.issued_at&&<p>Emitido em: {new Date(result.issued_at).toLocaleString("pt-MZ")}</p>}{result.document_fingerprint&&<p>Impressão digital: {result.document_fingerprint}</p>}<p>{result.notice}</p></>}</article>;
}