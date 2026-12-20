"use client";

import { useState } from "react";

type Experience = "business" | "owner" | "customer";
type Section = "Visão geral" | "Viaturas" | "Reservas" | "Clientes" | "Contratos" | "Financeiro";

const nav: { label: Section; icon: string }[] = [
  { label: "Visão geral", icon: "◫" },
  { label: "Viaturas", icon: "▣" },
  { label: "Reservas", icon: "▦" },
  { label: "Clientes", icon: "♙" },
  { label: "Contratos", icon: "▤" },
  { label: "Financeiro", icon: "◈" }
];

function Brand() {
  return <div className="brand"><span className="brand-mark">R</span><span>rentflow<span className="brand-dot">.</span></span></div>;
}

function Metric({ label, value, note, trend }: { label: string; value: string; note: string; trend?: string }) {
  return <article className="metric-card"><div className="metric-label">{label}</div><div className="metric-value">{value}</div><div className="metric-foot">{trend && <span className="trend">{trend}</span>}<span>{note}</span></div></article>;
}

function BusinessView({ section, setSection }: { section: Section; setSection: (s: Section) => void }) {
  return <div className="workspace">
    <aside className="sidebar">
      <Brand />
      <div className="workspace-switch"><span className="workspace-avatar">M</span><span><b>Maputo Rent</b><small>Plano Individual</small></span><span className="chevron">⌄</span></div>
      <div className="nav-caption">MENU PRINCIPAL</div>
      <nav>{nav.map(item => <button key={item.label} onClick={() => setSection(item.label)} className={section === item.label ? "nav-item active" : "nav-item"}><span className="nav-icon">{item.icon}</span>{item.label}{item.label === "Reservas" && <span className="nav-count">3</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-card"><span className="help-icon">✳</span><b>Precisa de ajuda?</b><p>Estamos aqui para apoiar a gestão do seu negócio.</p><button>Centro de ajuda <span>↗</span></button></div><div className="profile"><div className="profile-avatar">AL</div><span><b>Administrador</b><small>Locador</small></span><span className="chevron">···</span></div></div>
    </aside>
    <main className="main-panel">
      <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> {section}</div><div className="top-actions"><button className="icon-button" aria-label="Notificações">♧<i /></button><div className="top-divider" /><div className="user-chip"><div className="profile-avatar">AL</div><span><b>André Langa</b><small>Administrador</small></span><span>⌄</span></div></div></header>
      <div className="page-content">
        <div className="welcome-row"><div><div className="eyebrow">QUARTA-FEIRA, 20 DE DEZEMBRO DE 2026</div><h1>{section === "Visão geral" ? "Bom dia, André" : section}</h1><p>{section === "Visão geral" ? "Aqui está o resumo do seu negócio hoje." : "Acompanhe e organize esta área do seu negócio."}</p></div><button className="primary-button" onClick={() => setSection("Reservas")}><span>＋</span> Nova reserva</button></div>
        {section === "Visão geral" ? <>
          <div className="metrics-grid"><Metric label="Receita confirmada" value="184.500 <small>MT</small>" note="vs. período anterior" trend="↗ 12,8%" /><Metric label="Reservas activas" value="08" note="3 aguardam confirmação" /><Metric label="Viaturas disponíveis" value="05" note="de uma frota de 12" /><Metric label="Valores por liquidar" value="32.000 <small>MT</small>" note="Acompanhe o estado das liquidações" /></div>
          <div className="content-grid"><section className="panel revenue-panel"><div className="panel-heading"><div><h2>Desempenho do negócio</h2><p>Receitas confirmadas ao longo do período</p></div><button className="select-button">Últimos 7 dias⌄</button></div><div className="chart-summary"><strong>184.500 MT</strong><span className="trend">↗ 12,8%</span><small>em receitas confirmadas</small></div><div className="chart"><div className="chart-y"><span>200k</span><span>150k</span><span>100k</span><span>50k</span><span>0</span></div><div className="chart-area"><div className="grid-line g1"/><div className="grid-line g2"/><div className="grid-line g3"/><div className="grid-line g4"/><svg viewBox="0 0 620 180" preserveAspectRatio="none" role="img" aria-label="Gráfico ilustrativo de receitas"><defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#c8a875" stopOpacity=".25"/><stop offset="100%" stopColor="#c8a875" stopOpacity="0"/></linearGradient></defs><path d="M0 145 C40 138 48 110 92 119 S150 145 190 98 S250 104 280 84 S340 116 375 72 S430 92 465 50 S520 69 550 30 S590 48 620 12 L620 180 L0 180Z" fill="url(#fill)"/><path d="M0 145 C40 138 48 110 92 119 S150 145 190 98 S250 104 280 84 S340 116 375 72 S430 92 465 50 S520 69 550 30 S590 48 620 12" fill="none" stroke="#b9945c" strokeWidth="3" vectorEffect="non-scaling-stroke"/></svg><div className="chart-x"><span>14 Dez</span><span>15 Dez</span><span>16 Dez</span><span>17 Dez</span><span>18 Dez</span><span>19 Dez</span><span>20 Dez</span></div></div></div></section>
          <section className="panel availability-panel"><div className="panel-heading"><div><h2>Estado da frota</h2><p>Disponibilidade actual</p></div><button className="more-button">···</button></div><div className="fleet-ring"><div className="ring-inner"><strong>12</strong><small>viaturas</small></div></div><div className="fleet-legend"><div><i className="dot available"/>Disponíveis <b>05</b></div><div><i className="dot rented"/>Alugadas <b>06</b></div><div><i className="dot service"/>Em manutenção <b>01</b></div></div></section></div>
          <section className="panel bookings-panel"><div className="panel-heading"><div><h2>Reservas recentes</h2><p>Últimas movimentações da sua operação</p></div><button className="text-button" onClick={() => setSection("Reservas")}>Ver todas <span>→</span></button></div><div className="table-wrap"><table><thead><tr><th>CLIENTE</th><th>VIATURA</th><th>PERÍODO</th><th>VALOR</th><th>ESTADO</th><th /></tr></thead><tbody><tr><td><div className="client-cell"><span className="client-avatar">JM</span><span><b>João Mucavele</b><small>RF-2026-084</small></span></div></td><td>Toyota Corolla <small className="subline">Matrícula ABL 24-18</small></td><td>20 — 23 Dez</td><td><b>18.000 MT</b></td><td><span className="status confirmed">Confirmada</span></td><td>···</td></tr><tr><td><div className="client-cell"><span className="client-avatar alt">SC</span><span><b>Sarah Chongo</b><small>RF-2026-083</small></span></div></td><td>Hyundai Tucson <small className="subline">Matrícula ABL 91-07</small></td><td>21 — 25 Dez</td><td><b>32.000 MT</b></td><td><span className="status pending">Pendente</span></td><td>···</td></tr><tr><td><div className="client-cell"><span className="client-avatar third">FC</span><span><b>Fernando Cossa</b><small>RF-2026-082</small></span></div></td><td>Nissan X-Trail <small className="subline">Matrícula ABL 52-63</small></td><td>22 — 24 Dez</td><td><b>24.000 MT</b></td><td><span className="status review">Em verificação</span></td><td>···</td></tr></tbody></table></div></section>
        </> : <section className="panel placeholder-panel"><div className="placeholder-icon">{nav.find(n=>n.label===section)?.icon}</div><h2>{section}</h2><p>Esta área está representada no protótipo de navegação. O desenho funcional detalhado será desenvolvido no milestone correspondente.</p><div className="placeholder-tags"><span>Experiência Business Web</span><span>RentFlow Core</span><span>M1 → M2</span></div><button className="secondary-button" onClick={() => setSection("Visão geral")}>Voltar à visão geral</button></section>}
        <footer className="footer"><span>© 2026 RentFlow · Uma solução ALINVEST</span><span>Protótipo de experiência · Dados ilustrativos</span></footer>
      </div>
    </main>
  </div>;
}

function PhoneFrame({ children, label }: { children: React.ReactNode; label: string }) {
  return <div className="phone-column"><div className="phone-label">{label}</div><div className="phone-frame"><div className="phone-notch"/>{children}</div></div>;
}

function OwnerApp() {
  const [tab, setTab] = useState("Início");
  return <PhoneFrame label="BUSINESS APP · LOCADOR"><div className="phone-screen"><div className="mobile-top"><Brand/><span className="mobile-bell">♧</span></div><div className="mobile-greeting"><small>QUARTA-FEIRA, 20 DEZ</small><h2>Bom dia, André 👋</h2><p>O seu negócio está em movimento.</p></div><div className="mobile-balance"><span>Receita confirmada</span><strong>184.500 <small>MT</small></strong><span className="balance-trend">↗ 12,8% este mês</span></div><div className="mobile-section-title">Resumo da operação <span>Ver detalhes →</span></div><div className="mobile-stats"><div><b>08</b><small>Reservas activas</small></div><div><b>05</b><small>Viaturas livres</small></div><div><b>03</b><small>Acções pendentes</small></div></div><div className="mobile-section-title">Atenção necessária <span className="alert-count">2</span></div><div className="mobile-task"><span className="task-symbol amber">!</span><span><b>Reserva por confirmar</b><small>Sarah Chongo · Hyundai Tucson</small></span><span>›</span></div><div className="mobile-task"><span className="task-symbol blue">↗</span><span><b>Devolução prevista</b><small>Toyota Corolla · Hoje, 16:00</small></span><span>›</span></div><div className="mobile-section-title">Acesso rápido</div><div className="quick-actions"><button>＋<small>Reserva</small></button><button>▣<small>Viatura</small></button><button>▤<small>Despesa</small></button><button>◎<small>Ocorrência</small></button></div><div className="phone-tabbar">{["Início","Frota","Reservas","Conta"].map((t,i)=><button onClick={()=>setTab(t)} className={tab===t?"selected":""} key={t}><span>{["⌂","▣","▦","♙"][i]}</span>{t}</button>)}</div></div></PhoneFrame>;
}

function CustomerApp() {
  const [tab, setTab] = useState("Início");
  return <PhoneFrame label="CUSTOMER APP · LOCATÁRIO"><div className="phone-screen customer-screen"><div className="customer-top"><Brand/><button>Entrar</button></div><div className="customer-hero"><div className="eyebrow">ALUGUER SEM COMPLICAÇÕES</div><h2>A sua próxima viagem começa aqui.</h2><p>Acompanhe reservas, contratos e pagamentos num só lugar.</p><div className="hero-car"><div className="car-glow"/><div className="car-art">🚙</div><span>RENTFLOW MOBILITY</span></div></div><div className="customer-content"><div className="mobile-section-title">A sua reserva <span className="status confirmed">Confirmada</span></div><div className="reservation-card"><div className="reservation-car"><span>🚙</span><div><b>Toyota Corolla</b><small>ABL 24-18 · Branco</small></div></div><div className="reservation-dates"><div><small>LEVANTAMENTO</small><b>20 Dez · 10:00</b><span>Maputo</span></div><div><small>DEVOLUÇÃO</small><b>23 Dez · 10:00</b><span>Maputo</span></div></div><div className="reservation-progress"><span/></div><div className="progress-caption">Aluguer em curso <b>Dia 1 de 3</b></div><button className="customer-outline">Ver detalhes da reserva <span>→</span></button></div><div className="mobile-section-title">O que precisa de fazer?</div><div className="customer-action"><span className="task-symbol blue">▤</span><span><b>Consultar contrato</b><small>Leia as condições do aluguer</small></span><span>›</span></div><div className="customer-action"><span className="task-symbol amber">↗</span><span><b>Enviar comprovativo</b><small>Associe o pagamento à reserva</small></span><span>›</span></div></div><div className="phone-tabbar">{["Início","Reservas","Documentos","Perfil"].map((t,i)=><button onClick={()=>setTab(t)} className={tab===t?"selected":""} key={t}><span>{["⌂","▦","▤","♙"][i]}</span>{t}</button>)}</div></div></PhoneFrame>;
}

export default function Home() {
  const [experience, setExperience] = useState<Experience>("business");
  const [section, setSection] = useState<Section>("Visão geral");
  return <div className="prototype">
    <div className="prototype-bar"><div><span className="live-dot"/> RENTFLOW <span className="prototype-tag">UI/UX PROTOTYPE</span></div><div className="prototype-note">M1 · Fundação visual e experiências integradas <span>v0.1</span></div></div>
    <div className="experience-switcher"><div className="switcher-copy"><span>EXPERIÊNCIAS DO ECOSSISTEMA</span><b>Explore o RentFlow</b></div><div className="switcher-tabs"><button onClick={()=>setExperience("business")} className={experience==="business"?"chosen":""}><span>▦</span> Business Web</button><button onClick={()=>setExperience("owner")} className={experience==="owner"?"chosen":""}><span>▣</span> Business App</button><button onClick={()=>setExperience("customer")} className={experience==="customer"?"chosen":""}><span>◉</span> Customer App</button></div></div>
    {experience==="business" ? <BusinessView section={section} setSection={setSection}/> : <div className="mobile-stage"><div className="mobile-stage-copy"><div className="eyebrow">EXPERIÊNCIA MÓVEL</div><h1>{experience==="owner"?"Gestão em movimento.":"Tudo sobre o seu aluguer, sempre consigo."}</h1><p>{experience==="owner"?"As principais operações do locador, disponíveis fora do escritório.":"Uma experiência simples para acompanhar o aluguer do início ao fim."}</p><div className="stage-features">{(experience==="owner"?["Aprovar reservas e acompanhar operações","Recolher evidências na entrega e devolução","Consultar cobranças e liquidações"]:["Consultar reservas e contratos","Submeter documentos e comprovativos","Acompanhar entregas, devoluções e histórico"]).map(x=><div key={x}><span>✓</span>{x}</div>)}</div></div>{experience==="owner"?<OwnerApp/>:<CustomerApp/>}</div>}
    <div className="prototype-footnote"><span>◈</span> Protótipo navegável com dados fictícios. Não representa ainda funcionalidades ligadas a serviços ou dados reais.</div>
  </div>;
}
