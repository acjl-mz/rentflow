"use client";

import { useEffect, useRef, useState } from "react";

type QRCodeConstructor = {
  new (element: HTMLElement, options: {
    text: string; width: number; height: number; colorDark: string;
    colorLight: string; correctLevel: number; useSVG: boolean;
  }): unknown;
  CorrectLevel: { M: number };
};

declare global {
  interface Window { QRCode?: QRCodeConstructor }
}

let qrScriptPromise: Promise<void> | null = null;
function loadQrGenerator() {
  if (typeof window === "undefined") return Promise.reject(new Error("QR apenas disponível no navegador."));
  if (window.QRCode) return Promise.resolve();
  if (!qrScriptPromise) {
    qrScriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "/vendor/qrcode.js";
      script.async = true;
      script.onload = () => window.QRCode ? resolve() : reject(new Error("Gerador QR indisponível."));
      script.onerror = () => reject(new Error("Não foi possível carregar o gerador QR local."));
      document.head.appendChild(script);
    }).catch(error => { qrScriptPromise = null; throw error; });
  }
  return qrScriptPromise;
}

export function ContractVerificationQr({ url }: { url: string }) {
  const target = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    setError("");
    setReady(false);
    void loadQrGenerator().then(() => {
      const QRCode = window.QRCode;
      if (!active || !target.current || !QRCode) return;
      target.current.replaceChildren();
      new QRCode(target.current, {
        text: url, width: 360, height: 360, colorDark: "#142B45",
        colorLight: "#FFFFFF", correctLevel: QRCode.CorrectLevel.M, useSVG: true,
      });
      const svg = target.current.querySelector("svg");
      if (svg) {
        svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
        svg.setAttribute("role", "img");
        svg.setAttribute("aria-label", "Código QR de verificação do contrato");
        svg.style.width = "100%";
        svg.style.height = "auto";
        setReady(true);
      } else {
        setError("O gerador não produziu um QR válido.");
      }
    }).catch(() => { if (active) setError("Não foi possível gerar o QR neste dispositivo."); });
    return () => { active = false; };
  }, [url]);

  function downloadSvg() {
    const svg = target.current?.querySelector("svg");
    if (!svg) return;
    const printable = svg.cloneNode(true) as SVGSVGElement;
    printable.setAttribute("width", "360");
    printable.setAttribute("height", "360");
    printable.style.width = "360px";
    printable.style.height = "360px";
    const source = new XMLSerializer().serializeToString(printable);
    const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = "rentflow-verificacao-contrato.svg";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(href), 1000);
  }

  return <div className="contract-qr-panel">
    <div className="contract-qr-image" ref={target} aria-live="polite" />
    {error && <p className="workspace-error" role="alert">{error}</p>}
    <p>Este código permite consultar o estado do registo no RentFlow. Não comprova propriedade ou regularidade legal da viatura.</p>
    <button className="secondary-button" type="button" onClick={downloadSvg} disabled={!ready || Boolean(error)}>Descarregar QR em SVG</button>
  </div>;
}
