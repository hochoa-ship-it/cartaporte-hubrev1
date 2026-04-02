import { useState, useEffect, useMemo, useCallback, useRef } from "react";

// ─── Config ───────────────────────────────────────────────────────────────────
const SYNC_EMAIL   = "ccp@millerfreight.com";
const SYNC_OPTIONS = [1, 2, 3, 5, 10];
const DEFAULT_SYNC = 3;
const SLA_IDEAL    = 5 * 60;
const SLA_MAX      = 25 * 60;

// ─── Turno helpers ────────────────────────────────────────────────────────────
const SHIFT_RULES = {
  laboral:    { label:"Horario laboral",   auto:true  },
  afterHours: { label:"After hours",       auto:false },
  weekend:    { label:"Fin de semana",     auto:false },
  nocturno:   { label:"Fuera de servicio", auto:false },
};
const getCurrentShift = (now = new Date()) => {
  const h = now.getHours(), d = now.getDay();
  if ([0,6].includes(d)) return "weekend";
  if (h >= 8  && h < 18) return "laboral";
  if (h >= 18 && h < 22) return "afterHours";
  return "nocturno";
};
const SHIFT_COLOR = { laboral:"#22c55e", afterHours:"#f59e0b", weekend:"#8b5cf6", nocturno:"#4a5568" };

// ─── Equipo ───────────────────────────────────────────────────────────────────
const TEAM_INIT = [
  { id:"t1", name:"Sofía Mendoza", initials:"SM", color:"#6c63ff", role:"Gestor Senior", celula:"OTR",         shifts:["laboral","afterHours"] },
  { id:"t2", name:"Diego Ríos",    initials:"DR", color:"#f5a623", role:"Gestor",         celula:"Cruce",       shifts:["laboral"] },
  { id:"t3", name:"Karla Vega",    initials:"KV", color:"#2ecc71", role:"Gestor",         celula:"Nacional",    shifts:["laboral","weekend"] },
  { id:"t4", name:"Tomás Ibarra",  initials:"TI", color:"#e74c3c", role:"Gestor Junior",  celula:"Los Ángeles", shifts:["afterHours","weekend"] },
];
const CELULAS      = ["Cruce","OTR","Los Ángeles","Nacional"];
const CELULA_COLOR = { "Cruce":"#3b82f6","OTR":"#8b5cf6","Los Ángeles":"#f59e0b","Nacional":"#2ecc71" };
const PRIO_ORDER   = { CRÍTICA:0, ALTA:1, MEDIA:2, BAJA:3 };
const MEDALS       = ["🥇","🥈","🥉"];
const RANK_COLORS  = ["#fbbf24","#94a3b8","#cd7f32"];

// ─── Seed data ────────────────────────────────────────────────────────────────
const seed = () => {
  const now = Date.now(), DAY = 86400000;
  const clientes = ["Transportes Ramírez S.A.","Logística del Norte S.C.","Grupo Alfa Industrial","Cementos del Bajío","Distribuciones Mexicanas","FlexiCarga MX","Agroservicios del Bajío","Logística Pacífico"];
  const tipos    = ["nueva carta porte","nueva carta porte","nueva carta porte","modificación","consulta"];
  const origs    = ["Guadalajara, Jal","Monterrey, NL","León, Gto","SLP, SLP","Puebla, Pue","Querétaro, Qro","Saltillo, Coah","Tijuana, BC"];
  const dests    = ["CDMX","Nuevo Laredo, Tamps","Aguascalientes","Querétaro, Qro","CDMX","Monterrey, NL","CDMX","Los Ángeles, CA"];

  const live = [
    { id:"CP-001", subject:"URGENTE: Carta Porte embarque hoy — T. Ramírez",
      from:"Carlos Ramírez", from_email:"c.ramirez@t-ramirez.com",
      inboxAt:new Date(now-3.1*60000).toISOString(), date:new Date(now-3.1*60000).toISOString(),
      prioridad:"CRÍTICA", tipo_solicitud:"nueva carta porte",
      empresa_solicitante:"Transportes Ramírez S.A.", celula:"Cruce",
      origen:"Guadalajara, Jal", destino:"CDMX", fecha_requerida:"Hoy 16:00h",
      tipo_mercancia:"Electrónica", peso_kg:"4,200", unidades:"85 cajas",
      numero_economico:"MF-442", operador:"Juan Pérez Torres",
      rfc_emisor:"RAMJ800101ABC", rfc_receptor:"MFSA010101XYZ",
      resumen:"Embarque programado hoy 16:00h. Cliente VIP recurrente.",
      body:"Solicito urgente carta porte HOY 16:00h\nOrigen: Guadalajara → CDMX\nPeso: 4,200 kg — 85 cajas electrónica",
      assignedTo:null, status:"abierto", respondedAt:null, closedVia:null, retrabajo:false },
    { id:"CP-002", subject:"Solicitud carta porte — Log. del Norte / MTY-Laredo",
      from:"Ana González", from_email:"agonzalez@lognorte.mx",
      inboxAt:new Date(now-18.4*60000).toISOString(), date:new Date(now-18.4*60000).toISOString(),
      prioridad:"ALTA", tipo_solicitud:"nueva carta porte",
      empresa_solicitante:"Logística del Norte S.C.", celula:"Cruce",
      origen:"Monterrey, NL", destino:"Nuevo Laredo, Tamps", fecha_requerida:"Mañana 08:00h",
      tipo_mercancia:"Autopartes", peso_kg:"12,500", unidades:"1 contenedor 40ft",
      numero_economico:"MF-317", operador:"Roberto Sánchez",
      rfc_emisor:"LNSC930505DEF", rfc_receptor:"MFSA010101XYZ",
      resumen:"Cruce frontal mañana — documentación de exportación requerida.",
      body:"Solicito carta porte cruce frontal Nuevo Laredo mañana 08:00h\nAutopartes 12,500 kg",
      assignedTo:"t2", status:"en_proceso", respondedAt:null, closedVia:null, retrabajo:false },
    { id:"CP-003", subject:"Corrección CP-2026-0089 — cambio de destino",
      from:"Miguel Herrera", from_email:"mherrera@grupoalfa.com",
      inboxAt:new Date(now-26*60000).toISOString(), date:new Date(now-26*60000).toISOString(),
      prioridad:"ALTA", tipo_solicitud:"modificación",
      empresa_solicitante:"Grupo Alfa Industrial", celula:"OTR",
      origen:"San Luis Potosí, SLP", destino:"Querétaro, Qro", fecha_requerida:"Esta tarde",
      tipo_mercancia:"Acero estructural", peso_kg:"28,000", unidades:"—",
      numero_economico:"MF-589", operador:"Luis Morales",
      rfc_emisor:"GAIF881212GHI", rfc_receptor:"MFSA010101XYZ",
      resumen:"Unidad ya en camino. Destino cambió de CDMX a Querétaro.",
      body:"Modificar carta porte CP-2026-0089\nDestino: CDMX → Querétaro\nUnidad ya salió hace 2h",
      assignedTo:"t1", status:"respondido", respondedAt:new Date(now-4*60000).toISOString(), closedVia:"correo", retrabajo:false },
    { id:"CP-004", subject:"Nueva solicitud — Cementos del Bajío",
      from:"Roberto Fuentes", from_email:"rfuentes@cembajio.mx",
      inboxAt:new Date(now-1.2*60000).toISOString(), date:new Date(now-1.2*60000).toISOString(),
      prioridad:"MEDIA", tipo_solicitud:"nueva carta porte",
      empresa_solicitante:"Cementos del Bajío", celula:"Nacional",
      origen:"León, Guanajuato", destino:"Aguascalientes", fecha_requerida:"Jueves",
      tipo_mercancia:"Cemento en sacos", peso_kg:"22,000", unidades:"440 sacos",
      numero_economico:null, operador:null,
      rfc_emisor:"CBSA751010JKL", rfc_receptor:"MFSA010101XYZ",
      resumen:"Solicitud estándar para el jueves.",
      body:"Solicitamos carta porte para el jueves.\nLeón, Gto. → Aguascalientes\n440 sacos / 22,000 kg",
      assignedTo:null, status:"abierto", respondedAt:null, closedVia:null, retrabajo:false },
    { id:"CP-005", subject:"Cotización rutas semanales 2026 — Distrimex",
      from:"Patricia Morales", from_email:"pmorales@distrimex.com",
      inboxAt:new Date(now-47*60000).toISOString(), date:new Date(now-47*60000).toISOString(),
      prioridad:"BAJA", tipo_solicitud:"consulta",
      empresa_solicitante:"Distribuciones Mexicanas", celula:"Nacional",
      origen:null, destino:null, fecha_requerida:null, tipo_mercancia:"Varios",
      peso_kg:null, unidades:null, numero_economico:null, operador:null,
      rfc_emisor:null, rfc_receptor:null,
      resumen:"Cotización para rutas semanales recurrentes 2026.",
      body:"Evaluamos proveedores para rutas semanales 2026.\nCDMX→Puebla, CDMX→Qro, CDMX→Toluca",
      assignedTo:"t3", status:"en_proceso", respondedAt:null, closedVia:null, retrabajo:false },
  ];

  const agents = ["t1","t2","t3","t1","t2","t3","t1","t3"];
  const hist = Array.from({ length:60 }, (_,i) => {
    const daysAgo = Math.floor(i/5), ag = agents[i % agents.length];
    const respSecs = ag==="t3" ? 180+Math.floor(Math.random()*240)
                   : ag==="t1" ? 300+Math.floor(Math.random()*600)
                   :             420+Math.floor(Math.random()*900);
    const dOff = daysAgo*DAY + Math.random()*DAY;
    const inboxT = new Date(now-dOff).toISOString();
    return {
      id:`CP-H${String(i+10).padStart(3,"0")}`,
      subject:`Carta porte ${clientes[i%clientes.length]} — ${origs[i%origs.length]}→${dests[i%dests.length]}`,
      from:`Contacto ${i+1}`, from_email:`contacto${i+1}@cliente.mx`,
      inboxAt:inboxT, date:inboxT,
      prioridad:["CRÍTICA","ALTA","ALTA","MEDIA","MEDIA","BAJA"][i%6],
      tipo_solicitud:tipos[i%tipos.length],
      empresa_solicitante:clientes[i%clientes.length], celula:CELULAS[i%CELULAS.length],
      origen:origs[i%origs.length], destino:dests[i%dests.length],
      fecha_requerida:null, tipo_mercancia:["Carga general","Autopartes","Electrónica","Alimentos","Acero"][i%5],
      peso_kg:String(4000+i*400), unidades:`${20+i} piezas`,
      numero_economico:`MF-${300+i}`, operador:`Operador ${i%8+1}`,
      rfc_emisor:`RFC${i}EMS`, rfc_receptor:"MFSA010101XYZ",
      resumen:`Solicitud de ${tipos[i%tipos.length]}.`,
      body:`Solicitud histórica ${i+1}\nOrigen: ${origs[i%origs.length]}\nDestino: ${dests[i%dests.length]}`,
      assignedTo:ag, status:"respondido",
      respondedAt:new Date(now-dOff+respSecs*1000).toISOString(),
      closedVia:i%3===0?"correo automático":"correo", retrabajo:i%9===0,
    };
  });
  return [...live, ...hist];
};

// ─── Util helpers ─────────────────────────────────────────────────────────────
const elapsedSec  = d => Math.floor((Date.now()-new Date(d).getTime())/1000);
const fmt         = s => { const m=Math.floor(s/60),sc=s%60; return m>0?`${m}m ${sc<10?"0":""}${sc}s`:`${sc}s`; };
const fmtMin      = s => { const m=Math.floor(s/60),sc=s%60; return `${m}m ${sc<10?"0":""}${sc}s`; };
const fmtDate     = s => { const d=new Date(s); return d.toLocaleDateString("es-MX",{day:"2-digit",month:"short",year:"2-digit"})+" "+d.toLocaleTimeString("es-MX",{hour:"2-digit",minute:"2-digit"}); };
const fmtDateShort= s => { const d=new Date(s),now=new Date(),diff=(now-d)/86400000; if(diff<1)return"Hoy "+d.toLocaleTimeString("es-MX",{hour:"2-digit",minute:"2-digit"}); if(diff<2)return"Ayer "+d.toLocaleTimeString("es-MX",{hour:"2-digit",minute:"2-digit"}); return d.toLocaleDateString("es-MX",{day:"2-digit",month:"short"})+" "+d.toLocaleTimeString("es-MX",{hour:"2-digit",minute:"2-digit"}); };
const slaInfo     = (t,e) => {
  if(t.status==="respondido"){const r=Math.floor((new Date(t.respondedAt)-new Date(t.date))/1000);return{zone:"done",pct:Math.min(100,(r/SLA_MAX)*100),label:`Respondido en ${fmt(r)}`,secs:r};}
  const pct=Math.min(100,(e/SLA_MAX)*100);
  if(e<=SLA_IDEAL) return{zone:"green", pct,label:`${fmt(SLA_IDEAL-e)} para ideal`};
  if(e<=SLA_MAX)   return{zone:"yellow",pct,label:`${fmt(SLA_MAX-e)} restantes`};
  return{zone:"red",pct:100,label:`VENCIDO +${fmt(e-SLA_MAX)}`};
};
const ZCOL = {green:"#22c55e",yellow:"#eab308",red:"#ef4444",done:"#4a5568"};
const startOfDay   = d => { const x=new Date(d); x.setHours(0,0,0,0); return x; };
const startOfWeek  = d => { const x=startOfDay(d); x.setDate(x.getDate()-x.getDay()); return x; };
const startOfMonth = d => { const x=new Date(d); x.setDate(1); x.setHours(0,0,0,0); return x; };
const inPeriod     = (dateStr,p) => { const d=new Date(dateStr),now=new Date(); if(p==="day")return d>=startOfDay(now); if(p==="week")return d>=startOfWeek(now); if(p==="month")return d>=startOfMonth(now); return true; };

// ─── CSS ─────────────────────────────────────────────────────────────────────
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=Syne:wght@400;600;800&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg:#07090d;--s1:#0e1117;--s2:#141922;--s3:#1a2130;
  --br:#222b38;--br2:#2d3a4d;
  --tx:#d8e0ee;--mu:#4a5568;--mu2:#6b7a8d;
  --green:#22c55e;--yellow:#eab308;--red:#ef4444;--blue:#3b82f6;--purple:#8b5cf6;
  --accent:#f59e0b;--gold:#fbbf24;--silver:#94a3b8;--bronze:#cd7f32;
  --mono:'IBM Plex Mono',monospace;--sans:'Syne',sans-serif;
}
html,body,#root{height:100%;overflow:hidden}
body{background:var(--bg);color:var(--tx);font-family:var(--sans);font-size:13px}
.app{display:grid;grid-template-rows:52px 40px 1fr;height:100vh;overflow:hidden}

/* topbar */
.tb{display:flex;align-items:center;padding:0 14px;border-bottom:1px solid var(--br);background:var(--s1);gap:10px}
.logo{font-family:var(--mono);font-size:10px;letter-spacing:2px;color:var(--accent);white-space:nowrap}
.tb-stats{display:flex;flex:1;justify-content:center;gap:1px}
.ts{display:flex;flex-direction:column;align-items:center;padding:2px 10px;border-right:1px solid var(--br)}
.ts:last-child{border:none}
.ts-v{font-family:var(--mono);font-size:14px;font-weight:600;line-height:1}
.ts-l{font-size:7px;color:var(--mu2);letter-spacing:1.5px;margin-top:2px}
.tb-r{display:flex;gap:6px;align-items:center}
.sync-email{font-family:var(--mono);font-size:8px;color:var(--mu2);padding:3px 7px;border:1px solid var(--br);border-radius:4px;white-space:nowrap}
.sync-interval-select{padding:3px 6px;border-radius:4px;border:1px solid var(--br);background:var(--s2);color:var(--tx);font-family:var(--mono);font-size:8px;cursor:pointer;outline:none}
.sync-timer-wrap{display:flex;flex-direction:column;align-items:flex-end}
.sync-countdown{font-family:var(--mono);font-size:11px;font-weight:600;line-height:1}
.sync-lbl{font-size:7px;color:var(--mu2);letter-spacing:.5px;margin-top:1px}
.sync-prog{width:56px;height:2px;background:var(--br);border-radius:2px;overflow:hidden;margin-top:3px}
.sync-bar{height:100%;border-radius:2px;background:var(--accent);transition:width .5s linear}
.shift-badge{display:flex;align-items:center;gap:5px;padding:4px 9px;border-radius:4px;border:1px solid;font-family:var(--mono);font-size:8px;font-weight:600;letter-spacing:.5px;white-space:nowrap}
@keyframes blink{0%,100%{opacity:1}50%{opacity:.3}}
.blink{animation:blink 2s ease-in-out infinite}
.btn{display:flex;align-items:center;gap:5px;padding:6px 11px;border-radius:5px;border:1px solid var(--br);background:transparent;color:var(--tx);font-family:var(--mono);font-size:9px;cursor:pointer;transition:all .15s;letter-spacing:.5px;white-space:nowrap}
.btn:hover{background:var(--s2);border-color:var(--br2)}
.btn.p{background:var(--accent);color:#000;border-color:var(--accent);font-weight:600}
.btn.p:hover{opacity:.85}
.btn:disabled{opacity:.3;cursor:not-allowed}
@keyframes spin{to{transform:rotate(360deg)}}
.sp{animation:spin .7s linear infinite;display:inline-block}

/* tabs */
.tabs{display:flex;align-items:center;border-bottom:1px solid var(--br);background:var(--s1);padding:0 14px;gap:2px;overflow-x:auto}
.tab{padding:0 14px;height:39px;display:flex;align-items:center;font-family:var(--mono);font-size:9px;letter-spacing:1px;cursor:pointer;color:var(--mu2);border-bottom:2px solid transparent;transition:all .15s;white-space:nowrap;gap:5px;flex-shrink:0}
.tab:hover{color:var(--tx)}.tab.on{color:var(--accent);border-bottom-color:var(--accent)}
.tbadge{background:var(--red);color:#fff;font-family:var(--mono);font-size:7px;font-weight:600;padding:1px 5px;border-radius:10px;min-width:15px;text-align:center}
.tbadge.g{background:var(--green)}.tbadge.b{background:var(--blue)}

/* hub layout */
.body{display:grid;grid-template-columns:210px 1fr 285px;overflow:hidden;height:100%}

/* team */
.team{border-right:1px solid var(--br);background:var(--s1);overflow-y:auto;padding:11px 8px}
.p-title{font-family:var(--mono);font-size:7px;letter-spacing:2px;color:var(--mu2);margin-bottom:8px;padding:0 2px}
.ac{border-radius:7px;border:1px solid var(--br);background:var(--s2);padding:9px;margin-bottom:5px;cursor:pointer;transition:all .15s}
.ac:hover{border-color:var(--br2)}.ac.sel{border-color:var(--accent)}.ac.offline{opacity:.38}
.ac-top{display:flex;align-items:center;gap:7px;margin-bottom:5px}
.av{width:27px;height:27px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:var(--mono);font-size:9px;font-weight:600;color:#000;flex-shrink:0}
.av-sm{width:17px;height:17px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:var(--mono);font-size:7px;font-weight:600;color:#000;flex-shrink:0}
.av-lg{width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:var(--mono);font-size:13px;font-weight:600;color:#000;flex-shrink:0}
.ai{flex:1;min-width:0}
.an{font-size:11px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ar{font-size:8px;color:var(--mu2);margin-top:1px}
.cpill{font-family:var(--mono);font-size:7px;padding:1px 5px;border-radius:3px;font-weight:600;display:inline-block}
.lb-r{display:flex;justify-content:space-between;margin-bottom:2px;margin-top:4px}
.lb-r span{font-family:var(--mono);font-size:8px;color:var(--mu2)}
.lb{height:3px;background:var(--br);border-radius:2px;overflow:hidden}
.lf{height:100%;border-radius:2px;transition:width .4s}
.avail-row{display:flex;align-items:center;justify-content:space-between;margin-top:5px}
.avail-label{font-family:var(--mono);font-size:8px;color:var(--mu2)}
.toggle{position:relative;width:30px;height:16px;cursor:pointer;flex-shrink:0}
.toggle input{opacity:0;width:0;height:0;position:absolute}
.toggle-track{position:absolute;inset:0;border-radius:8px;background:var(--s3);border:1px solid var(--br);transition:all .2s}
.toggle input:checked~.toggle-track{background:var(--green);border-color:var(--green)}
.toggle-thumb{position:absolute;top:2px;left:2px;width:10px;height:10px;border-radius:50%;background:#fff;transition:transform .2s}
.toggle input:checked~.toggle-thumb{transform:translateX(14px)}
.mt{margin-top:5px;display:flex;flex-direction:column;gap:2px}
.mt-item{font-size:9px;padding:3px 6px;border-radius:3px;background:var(--s3);color:var(--mu2);display:flex;align-items:center;justify-content:space-between;cursor:pointer;transition:background .15s}
.mt-item:hover{background:var(--br2);color:var(--tx)}
.mt-dot{width:5px;height:5px;border-radius:50%;flex-shrink:0}

/* ticket list */
.tl{overflow-y:auto;background:var(--bg);padding:12px}
.tl-hd{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;gap:6px;flex-wrap:wrap}
.tl-title{font-family:var(--mono);font-size:8px;letter-spacing:2px;color:var(--mu2)}
.tl-filters{display:flex;gap:4px;align-items:center;flex-wrap:wrap}
.f-select{padding:3px 7px;border-radius:3px;border:1px solid var(--br);background:var(--s2);color:var(--tx);font-family:var(--mono);font-size:8px;cursor:pointer;outline:none}
.sb-btn{padding:3px 7px;border-radius:3px;border:1px solid var(--br);background:transparent;color:var(--mu2);font-family:var(--mono);font-size:8px;cursor:pointer;transition:all .15s}
.sb-btn.act,.sb-btn:hover{background:var(--s2);color:var(--tx);border-color:var(--br2)}
.inbox-time{font-family:var(--mono);font-size:8px;padding:1px 5px;border-radius:3px;background:rgba(59,130,246,.1);color:var(--blue);border:1px solid rgba(59,130,246,.15)}
.tc{background:var(--s1);border:1px solid var(--br);border-radius:8px;padding:11px 11px 9px;margin-bottom:5px;cursor:pointer;transition:all .2s;position:relative;overflow:hidden}
.tc::before{content:'';position:absolute;left:0;top:0;bottom:0;width:3px}
.tc.C::before{background:var(--red)}.tc.A::before{background:var(--yellow)}.tc.M::before{background:var(--blue)}.tc.B::before{background:var(--mu)}
.tc:hover{border-color:var(--br2);transform:translateY(-1px)}.tc.sel{border-color:var(--accent);background:var(--s2)}
.tc-top{display:flex;align-items:center;gap:4px;margin-bottom:4px;flex-wrap:wrap}
.tc-id{font-family:var(--mono);font-size:8px;color:var(--mu2);flex:1}
.chip{font-family:var(--mono);font-size:7px;font-weight:600;padding:2px 5px;border-radius:3px;letter-spacing:.5px}
.cp-C{background:rgba(239,68,68,.15);color:var(--red)}.cp-A{background:rgba(234,179,8,.12);color:var(--yellow)}.cp-M{background:rgba(59,130,246,.12);color:var(--blue)}.cp-B{background:var(--s3);color:var(--mu2)}
.cs-a{background:rgba(239,68,68,.1);color:var(--red)}.cs-e{background:rgba(234,179,8,.1);color:var(--yellow)}.cs-r{background:rgba(34,197,94,.1);color:var(--green)}
.tc-sub{font-size:11px;font-weight:600;line-height:1.35;margin-bottom:3px}
.tc-from{font-size:9px;color:var(--mu2);margin-bottom:5px;display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap}
.sla{margin-bottom:5px}
.sla-track{height:3px;background:var(--br);border-radius:2px;overflow:hidden;margin-bottom:2px}
.sla-fill{height:100%;border-radius:2px;transition:width 1s linear}
.sla-lr{display:flex;justify-content:space-between}
.sla-lbl{font-family:var(--mono);font-size:8px}
@keyframes rp{0%,100%{opacity:1}50%{opacity:.4}}
.tc-bot{display:flex;align-items:center;justify-content:space-between}
.ag-mini{display:flex;align-items:center;gap:4px;cursor:pointer}
.ag-nm{font-size:9px;color:var(--mu2)}
.alink{font-size:9px;color:var(--mu2);cursor:pointer;border:1px dashed var(--br);border-radius:3px;padding:2px 6px;font-family:var(--mono);transition:all .15s}
.alink:hover{color:var(--accent);border-color:var(--accent)}
.take-btn{font-size:9px;cursor:pointer;border:1px solid;border-radius:3px;padding:2px 7px;font-family:var(--mono);font-weight:600;transition:all .15s;background:transparent}
.take-btn:hover{opacity:.8}
.route-sm{font-size:8px;color:var(--mu);font-family:var(--mono)}

/* detail */
.dp{border-left:1px solid var(--br);background:var(--s1);display:flex;flex-direction:column;overflow:hidden}
.dp-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:8px}
.dp-empty-ico{font-size:28px;opacity:.12}
.dp-empty-txt{font-family:var(--mono);font-size:9px;letter-spacing:2px;color:var(--mu2)}
.dh{padding:13px;border-bottom:1px solid var(--br);flex-shrink:0}
.dh-chips{display:flex;gap:5px;align-items:center;margin-bottom:5px;flex-wrap:wrap}
.dh-title{font-size:12px;font-weight:700;line-height:1.35;margin-bottom:3px}
.dh-from{font-size:10px;color:var(--mu2);margin-bottom:2px}
.dh-inbox{font-size:9px;color:var(--blue);font-family:var(--mono)}
.sla-big{margin-top:8px;padding:8px 10px;border-radius:6px;border:1px solid}
.sla-big-row{display:flex;align-items:center;justify-content:space-between;margin-bottom:4px}
.sla-big-lbl{font-family:var(--mono);font-size:8px;letter-spacing:.5px}
.sla-big-val{font-family:var(--mono);font-size:15px;font-weight:600}
.sla-big-bar{height:4px;background:var(--br);border-radius:3px;overflow:hidden}
.sla-ms-row{display:flex;justify-content:space-between;margin-top:3px}
.sla-ms{font-family:var(--mono);font-size:7px;color:var(--mu2)}
@keyframes bp{0%,100%{border-color:rgba(239,68,68,.3)}50%{border-color:rgba(239,68,68,.7)}}
.closed-via{display:inline-flex;align-items:center;gap:5px;font-family:var(--mono);font-size:8px;padding:3px 7px;border-radius:3px;background:rgba(34,197,94,.08);color:var(--green);border:1px solid rgba(34,197,94,.2);margin-top:5px}
.db{padding:12px;overflow-y:auto;flex:1}
.slbl{font-family:var(--mono);font-size:7px;letter-spacing:2px;color:var(--mu2);margin-bottom:5px;margin-top:12px}
.slbl:first-child{margin-top:0}
.dg{display:grid;grid-template-columns:1fr 1fr;gap:4px}
.dc{background:var(--s2);border-radius:5px;padding:7px 9px}
.dc.full{grid-column:1/-1}
.dc-l{font-size:8px;color:var(--mu2);margin-bottom:2px}
.dc-v{font-family:var(--mono);font-size:10px;line-height:1.4}
.epre{background:var(--s2);border-radius:5px;padding:9px;font-size:10px;color:var(--mu2);line-height:1.7;max-height:100px;overflow-y:auto;white-space:pre-wrap;font-family:var(--mono)}
.df{padding:10px 12px;border-top:1px solid var(--br);display:flex;gap:5px;flex-shrink:0}

/* ── ANALYTICS ── */
.analytics{overflow-y:auto;padding:18px 20px;background:var(--bg);height:100%}
.an-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;gap:10px;flex-wrap:wrap}
.an-title{font-family:var(--mono);font-size:10px;letter-spacing:2px;color:var(--mu2)}
.ptabs{display:flex;gap:3px}
.ptab{padding:4px 10px;border-radius:4px;border:1px solid var(--br);background:transparent;color:var(--mu2);font-family:var(--mono);font-size:8px;cursor:pointer;transition:all .15s}
.ptab.on{background:var(--accent);color:#000;border-color:var(--accent);font-weight:600}
.ptab:hover:not(.on){background:var(--s2);color:var(--tx)}
.an-stabs{display:flex;gap:3px;margin-bottom:14px;flex-wrap:wrap}
.astab{padding:5px 13px;border-radius:5px;border:1px solid var(--br);background:transparent;color:var(--mu2);font-family:var(--mono);font-size:8px;cursor:pointer;transition:all .15s;letter-spacing:.5px}
.astab.on{background:var(--s2);color:var(--tx);border-color:var(--br2)}
.astab:hover:not(.on){background:var(--s2)}
.kpi-row{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:16px}
.kpi{background:var(--s1);border:1px solid var(--br);border-radius:9px;padding:13px 14px}
.kpi-val{font-family:var(--mono);font-size:24px;font-weight:600;line-height:1;margin-bottom:3px}
.kpi-lbl{font-size:8px;color:var(--mu2);font-family:var(--mono);letter-spacing:.5px}
.kpi-sub{font-size:9px;color:var(--mu);margin-top:3px}
.an-grid{display:grid;grid-template-columns:1fr 1fr;gap:11px;margin-bottom:11px}
.an-card{background:var(--s1);border:1px solid var(--br);border-radius:9px;padding:14px}
.an-card.full{grid-column:1/-1}
.an-card-title{font-family:var(--mono);font-size:8px;letter-spacing:2px;color:var(--mu2);margin-bottom:12px}
.bar-chart{display:flex;flex-direction:column;gap:6px}
.bar-row{display:flex;align-items:center;gap:8px}
.bar-label{font-size:10px;width:95px;flex-shrink:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bar-track{flex:1;height:7px;background:var(--s3);border-radius:4px;overflow:hidden}
.bar-fill{height:100%;border-radius:4px;transition:width .5s cubic-bezier(.4,0,.2,1)}
.bar-val{font-family:var(--mono);font-size:9px;color:var(--mu2);width:24px;text-align:right;flex-shrink:0}
.sparkline{display:flex;align-items:flex-end;gap:3px;height:36px;margin-top:6px}
.spark-bar{flex:1;border-radius:2px 2px 0 0;min-height:2px}
.spark-labels{display:flex;justify-content:space-between;margin-top:3px}
.spark-lbl{font-family:var(--mono);font-size:7px;color:var(--mu2)}

/* leaderboard */
.lb-table{display:flex;flex-direction:column;gap:5px}
.lb-item{display:flex;align-items:center;gap:9px;padding:8px 10px;border-radius:7px;background:var(--s2);border:1px solid transparent;transition:all .15s}
.lb-item.r1{border-color:rgba(251,191,36,.3);background:rgba(251,191,36,.05)}
.lb-item.r2{border-color:rgba(148,163,184,.2)}
.lb-item.r3{border-color:rgba(205,127,50,.2)}
.lb-info{flex:1;min-width:0}
.lb-name{font-size:12px;font-weight:600}
.lb-sub{font-size:9px;color:var(--mu2);font-family:var(--mono);margin-top:1px}
.lb-metric-wrap{text-align:right}
.lb-metric{font-family:var(--mono);font-size:14px;font-weight:600}
.lb-metric-lbl{font-size:8px;color:var(--mu2);font-family:var(--mono)}
.lb-mini-bar{height:3px;background:var(--br);border-radius:2px;overflow:hidden;margin-top:3px;width:55px;margin-left:auto}
.lb-mini-fill{height:100%;border-radius:2px}

/* gauge */
.gauge-wrap{display:flex;align-items:center;gap:16px;margin-top:4px}
.gauge-circle{position:relative;width:86px;height:86px;flex-shrink:0}
.gauge-svg{width:100%;height:100%}
.gauge-text{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
.gauge-val{font-family:var(--mono);font-size:15px;font-weight:600;line-height:1}
.gauge-unit{font-family:var(--mono);font-size:8px;color:var(--mu2)}
.gauge-legend{display:flex;flex-direction:column;gap:5px;flex:1}
.gl-row{display:flex;align-items:center;gap:7px}
.gl-dot{width:7px;height:7px;border-radius:50%;flex-shrink:0}
.gl-label{font-size:10px;color:var(--mu2)}
.gl-val{font-family:var(--mono);font-size:10px;margin-left:auto}

/* ── CARTAS CERRADAS ── */
.closed-page{display:grid;grid-template-columns:1fr 310px;overflow:hidden;height:100%}
.closed-list-wrap{display:flex;flex-direction:column;overflow:hidden}
.closed-filters{display:flex;gap:6px;align-items:center;padding:10px 13px;border-bottom:1px solid var(--br);background:var(--s1);flex-wrap:wrap}
.hist-search{flex:1;min-width:150px;padding:6px 10px;border-radius:5px;border:1px solid var(--br);background:var(--s2);color:var(--tx);font-family:var(--mono);font-size:10px;outline:none}
.hist-search::placeholder{color:var(--mu2)}.hist-search:focus{border-color:var(--accent)}
.hselect{padding:5px 8px;border-radius:5px;border:1px solid var(--br);background:var(--s2);color:var(--tx);font-family:var(--mono);font-size:9px;cursor:pointer;outline:none}
.closed-list{overflow-y:auto;padding:12px;flex:1}
.hcard{background:var(--s1);border:1px solid var(--br);border-radius:8px;padding:10px 12px;cursor:pointer;transition:all .15s;position:relative;overflow:hidden;margin-bottom:5px}
.hcard::before{content:'';position:absolute;left:0;top:0;bottom:0;width:3px}
.hcard.C::before{background:var(--red)}.hcard.A::before{background:var(--yellow)}.hcard.M::before{background:var(--blue)}.hcard.B::before{background:var(--mu)}
.hcard:hover{border-color:var(--br2)}.hcard.sel{border-color:var(--accent);background:var(--s2)}
.hcard-top{display:flex;align-items:center;gap:5px;margin-bottom:4px;flex-wrap:wrap}
.hcard-id{font-family:var(--mono);font-size:8px;color:var(--mu2);flex:1}
.hcard-sub{font-size:11px;font-weight:600;line-height:1.35;margin-bottom:3px}
.hcard-meta{display:flex;gap:8px;flex-wrap:wrap}
.hcard-meta span{font-size:9px;color:var(--mu2)}
.resp-badge{font-family:var(--mono);font-size:8px;padding:2px 6px;border-radius:3px;font-weight:600}
.resp-fast{background:rgba(34,197,94,.12);color:var(--green)}.resp-ok{background:rgba(234,179,8,.1);color:var(--yellow)}.resp-slow{background:rgba(239,68,68,.12);color:var(--red)}
.retrabajo-badge{background:rgba(239,68,68,.1);color:var(--red);font-family:var(--mono);font-size:7px;padding:2px 6px;border-radius:3px;border:1px solid rgba(239,68,68,.2)}
.closed-detail{border-left:1px solid var(--br);background:var(--s1);display:flex;flex-direction:column;overflow:hidden}
.cd-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:8px}
.cd-empty-ico{font-size:26px;opacity:.12}
.cd-empty-txt{font-family:var(--mono);font-size:9px;letter-spacing:2px;color:var(--mu2)}
.cd-header{padding:13px;border-bottom:1px solid var(--br);flex-shrink:0}
.cd-body{padding:12px;overflow-y:auto;flex:1}
.cd-footer{padding:10px 12px;border-top:1px solid var(--br);display:flex;gap:6px;flex-shrink:0}
.reopen-btn{flex:1;display:flex;align-items:center;justify-content:center;gap:5px;padding:8px;border-radius:6px;border:1px solid rgba(234,179,8,.4);background:rgba(234,179,8,.08);color:var(--yellow);font-family:var(--mono);font-size:10px;font-weight:600;cursor:pointer;transition:all .2s}
.reopen-btn:hover{background:rgba(234,179,8,.15);border-color:var(--yellow)}
.timeline{display:flex;flex-direction:column;margin-top:8px}
.tl-step{display:flex;gap:9px;align-items:flex-start;padding-bottom:11px;position:relative}
.tl-step::before{content:'';position:absolute;left:6px;top:14px;bottom:0;width:1px;background:var(--br)}
.tl-step:last-child::before{display:none}
.tl-dot{width:13px;height:13px;border-radius:50%;border:2px solid;flex-shrink:0;margin-top:1px;background:var(--s3)}
.tl-lbl{font-size:11px;font-weight:600;margin-bottom:2px}
.tl-time{font-family:var(--mono);font-size:9px;color:var(--mu2)}

/* modal */
.ov{position:fixed;inset:0;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;z-index:100;backdrop-filter:blur(4px)}
.mo{background:var(--s2);border:1px solid var(--br2);border-radius:11px;padding:17px;min-width:255px}
.mo-t{font-family:var(--mono);font-size:9px;letter-spacing:1px;color:var(--mu2);margin-bottom:11px}
.ao{display:flex;align-items:center;gap:8px;padding:8px;border-radius:6px;cursor:pointer;border:1px solid transparent;transition:all .15s;margin-bottom:4px}
.ao:hover{background:var(--s3);border-color:var(--br)}.ao.chosen{border-color:var(--accent);background:var(--s3)}
.ao-i{flex:1}.ao-n{font-size:12px;font-weight:600}.ao-m{font-size:8px;color:var(--mu2);font-family:var(--mono);margin-top:1px}
.ao-load{font-family:var(--mono);font-size:10px;font-weight:600}
.unassign{width:100%;margin-top:6px;padding:7px;border-radius:5px;border:1px solid var(--br);background:transparent;color:var(--mu2);font-family:var(--mono);font-size:9px;cursor:pointer;transition:all .15s}
.unassign:hover{border-color:var(--red);color:var(--red)}
.mo-close{display:flex;justify-content:flex-end;margin-top:10px}

@keyframes slideIn{from{transform:translateX(120%)}to{transform:translateX(0)}}
.toast{position:fixed;bottom:20px;right:20px;padding:11px 15px;border-radius:8px;border:1px solid rgba(234,179,8,.4);background:rgba(15,17,24,.95);color:var(--yellow);font-family:var(--mono);font-size:10px;z-index:999;animation:slideIn .3s ease;backdrop-filter:blur(8px)}

::-webkit-scrollbar{width:3px}
::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:var(--br);border-radius:2px}
`;

// ─── SLA Components ───────────────────────────────────────────────────────────
function SlaInline({t,e}){
  const i=slaInfo(t,e),c=ZCOL[i.zone];
  return(<div className="sla">
    <div className="sla-track"><div className="sla-fill" style={{width:`${i.pct}%`,background:c,animation:i.zone==="red"?"rp 1s ease-in-out infinite":"none"}}/></div>
    <div className="sla-lr"><span className="sla-lbl" style={{color:c}}>{i.label}</span><span className="sla-lbl" style={{color:"var(--mu2)"}}>{fmt(e)}</span></div>
  </div>);
}
function SlaBig({t,e}){
  const i=slaInfo(t,e),c=ZCOL[i.zone];
  const bord={done:"rgba(74,85,104,.25)",green:"rgba(34,197,94,.2)",yellow:"rgba(234,179,8,.2)",red:"rgba(239,68,68,.35)"}[i.zone]||"rgba(239,68,68,.35)";
  const bg  ={done:"var(--s2)",green:"rgba(34,197,94,.04)",yellow:"rgba(234,179,8,.04)",red:"rgba(239,68,68,.06)"}[i.zone]||"rgba(239,68,68,.06)";
  return(<div className="sla-big" style={{borderColor:bord,background:bg,animation:i.zone==="red"?"bp 1.5s ease-in-out infinite":"none"}}>
    <div className="sla-big-row">
      <span className="sla-big-lbl" style={{color:c}}>{i.zone==="done"?"✓ RESPONDIDO":i.zone==="red"?"⚠ SLA VENCIDO":"⏱ SLA EN CURSO"}</span>
      <span className="sla-big-val" style={{color:c}}>{i.zone==="done"?`${fmt(i.secs)} resp.`:i.label}</span>
    </div>
    <div className="sla-big-bar"><div className="sla-fill" style={{width:`${i.pct}%`,height:"100%",background:c,animation:i.zone==="red"?"rp 1s ease-in-out infinite":"none"}}/></div>
    <div className="sla-ms-row"><span className="sla-ms">0</span><span className="sla-ms" style={{color:"var(--green)"}}>5m IDEAL</span><span className="sla-ms" style={{color:"var(--yellow)"}}>15m</span><span className="sla-ms" style={{color:"var(--red)"}}>25m MÁX</span></div>
  </div>);
}

// ─── Sync Timer ───────────────────────────────────────────────────────────────
function SyncTimer({intervalMin,lastSync,onSync,loading,loadMsg}){
  const [secsLeft,setSecsLeft]=useState(intervalMin*60);
  const [progress,setProgress]=useState(100);
  const ref=useRef(null);
  useEffect(()=>{
    const total=intervalMin*60;
    const tick=()=>{
      const elapsed=lastSync?Math.floor((Date.now()-lastSync)/1000):total;
      const left=Math.max(0,total-elapsed);
      setSecsLeft(left);setProgress((left/total)*100);
      if(left===0&&!loading)onSync();
    };
    tick();ref.current=setInterval(tick,1000);return()=>clearInterval(ref.current);
  },[intervalMin,lastSync,loading]);
  const m=Math.floor(secsLeft/60),s=secsLeft%60;
  const cc=secsLeft<30?"var(--red)":secsLeft<60?"var(--yellow)":"var(--tx)";
  if(loading)return(<div className="sync-timer-wrap"><div className="sync-countdown" style={{color:"var(--accent)"}}><span className="sp">↻</span> {loadMsg||"..."}</div><div className="sync-lbl">SINCRONIZANDO</div></div>);
  return(<div className="sync-timer-wrap">
    <div className="sync-countdown" style={{color:cc}}>{m}:{s<10?"0":""}{s}</div>
    <div className="sync-lbl">PRÓXIMO SYNC</div>
    <div className="sync-prog"><div className="sync-bar" style={{width:`${progress}%`}}/></div>
  </div>);
}

// ─── Bar Chart ────────────────────────────────────────────────────────────────
function BarChart({data}){
  const max=Math.max(...data.map(d=>d.val),1);
  return(<div className="bar-chart">{data.map(d=>(
    <div key={d.label} className="bar-row">
      <span className="bar-label">{d.label}</span>
      <div className="bar-track"><div className="bar-fill" style={{width:`${(d.val/max)*100}%`,background:d.color||"var(--accent)"}}/></div>
      <span className="bar-val">{d.val}</span>
    </div>
  ))}</div>);
}

// ─── Gauge ────────────────────────────────────────────────────────────────────
function Gauge({avgSecs,withinIdeal,withinMax,overMax}){
  const pct=Math.min(1,avgSecs/SLA_MAX);
  const color=avgSecs<=SLA_IDEAL?"#22c55e":avgSecs<=SLA_MAX?"#eab308":"#ef4444";
  const r=34,cx=43,cy=43,circ=2*Math.PI*r,dash=circ*pct;
  return(<div className="gauge-wrap">
    <div className="gauge-circle">
      <svg className="gauge-svg" viewBox="0 0 86 86">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--s3)" strokeWidth="6"/>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth="6"
          strokeDasharray={`${dash} ${circ-dash}`} strokeLinecap="round" transform={`rotate(-90 ${cx} ${cy})`}/>
      </svg>
      <div className="gauge-text">
        <span className="gauge-val" style={{color}}>{(avgSecs/60).toFixed(1)}</span>
        <span className="gauge-unit">min</span>
      </div>
    </div>
    <div className="gauge-legend">
      {[[withinIdeal,"var(--green)","≤ 5 min"],[withinMax-withinIdeal,"var(--yellow)","5–25 min"],[overMax,"var(--red)","> 25 min"]].map(([v,c,l])=>(
        <div key={l} className="gl-row">
          <div className="gl-dot" style={{background:c}}/>
          <span className="gl-label">{l}</span>
          <span className="gl-val" style={{color:v>0&&c==="var(--red)"?c:"var(--tx)"}}>{v}</span>
        </div>
      ))}
    </div>
  </div>);
}

// ─── LB Table ─────────────────────────────────────────────────────────────────
function LbTable({sorted,valFn,colorFn,sub}){
  return(<div className="lb-table">{sorted.map((ag,i)=>{
    const nums=sorted.map(s=>{const v=valFn(s);return typeof v==="string"?parseFloat(v)||0:v;});
    const myVal=typeof valFn(ag)==="string"?parseFloat(valFn(ag))||0:valFn(ag);
    const max=Math.max(...nums,1);
    return(<div key={ag.id} className={`lb-item${i===0?" r1":i===1?" r2":i===2?" r3":""}`}>
      <span style={{fontFamily:"var(--mono)",fontSize:13,width:22,textAlign:"center",flexShrink:0,color:i<3?RANK_COLORS[i]:"var(--mu2)"}}>{i<3?MEDALS[i]:`${i+1}`}</span>
      <div className="av" style={{background:ag.color,width:28,height:28,fontSize:9}}>{ag.initials}</div>
      <div className="lb-info"><div className="lb-name">{ag.name.split(" ")[0]}</div><div className="lb-sub">{ag.celula}</div></div>
      <div className="lb-metric-wrap">
        <div className="lb-metric" style={{color:colorFn(ag,i)}}>{valFn(ag)}</div>
        <div className="lb-metric-lbl">{sub}</div>
        <div className="lb-mini-bar"><div className="lb-mini-fill" style={{width:`${(myVal/max)*100}%`,background:colorFn(ag,i)}}/></div>
      </div>
    </div>);
  })}</div>);
}

// ─── Analytics Panel ──────────────────────────────────────────────────────────
function Analytics({tickets}){
  const [period,setPeriod]=useState("month");
  const [section,setSection]=useState("overview");
  const [lbMetric,setLbMetric]=useState("speed");

  const inP   =useMemo(()=>tickets.filter(t=>inPeriod(t.date,period)),[tickets,period]);
  const resp  =useMemo(()=>inP.filter(t=>t.status==="respondido"&&t.respondedAt),[inP]);
  const respD =useMemo(()=>tickets.filter(t=>t.status==="respondido"&&t.respondedAt&&inPeriod(t.date,"day")),[tickets]);
  const respW =useMemo(()=>tickets.filter(t=>t.status==="respondido"&&t.respondedAt&&inPeriod(t.date,"week")),[tickets]);

  const avgSecs=useMemo(()=>{const times=resp.map(t=>Math.floor((new Date(t.respondedAt)-new Date(t.date))/1000));return times.length?Math.round(times.reduce((a,b)=>a+b,0)/times.length):0;},[resp]);
  const withinIdeal=resp.filter(t=>Math.floor((new Date(t.respondedAt)-new Date(t.date))/1000)<=SLA_IDEAL).length;
  const withinMax  =resp.filter(t=>Math.floor((new Date(t.respondedAt)-new Date(t.date))/1000)<=SLA_MAX).length;
  const overMax    =resp.length-withinMax;

  const sparkData=useMemo(()=>Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);const start=startOfDay(d),end=new Date(start.getTime()+86400000);return{label:["D","L","M","X","J","V","S"][d.getDay()],val:tickets.filter(t=>{const td=new Date(t.date);return td>=start&&td<end;}).length};}), [tickets]);
  const sparkMax=Math.max(...sparkData.map(d=>d.val),1);

  const byCelula =CELULAS.map(c=>({label:c,val:inP.filter(t=>t.celula===c).length,color:CELULA_COLOR[c]}));
  const byAgent  =TEAM_INIT.map(a=>({label:a.name.split(" ")[0],val:inP.filter(t=>t.assignedTo===a.id).length,color:a.color})).filter(a=>a.val>0).sort((a,b)=>b.val-a.val);
  const clientMap={};inP.forEach(t=>{if(t.empresa_solicitante)clientMap[t.empresa_solicitante]=(clientMap[t.empresa_solicitante]||0)+1;});
  const byCliente=Object.entries(clientMap).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([label,val],i)=>({label,val,color:["var(--accent)","var(--blue)","var(--purple)","var(--green)","var(--yellow)","var(--mu2)"][i]}));
  const byTipo   =[{label:"Nueva c. porte",val:inP.filter(t=>t.tipo_solicitud==="nueva carta porte").length,color:"var(--accent)"},{label:"Modificación",val:inP.filter(t=>t.tipo_solicitud==="modificación").length,color:"var(--blue)"},{label:"Consulta",val:inP.filter(t=>t.tipo_solicitud==="consulta").length,color:"var(--mu2)"}];

  // leaderboard stats
  const lbStats=useMemo(()=>TEAM_INIT.map(ag=>{
    const mine=resp.filter(t=>t.assignedTo===ag.id);
    const times=mine.map(t=>Math.floor((new Date(t.respondedAt)-new Date(t.date))/1000));
    const avgS=times.length?Math.round(times.reduce((a,b)=>a+b,0)/times.length):99999;
    const retrab=mine.filter(t=>t.retrabajo).length;
    return{...ag,total:mine.length,totalDay:respD.filter(t=>t.assignedTo===ag.id).length,totalWeek:respW.filter(t=>t.assignedTo===ag.id).length,avgSecs:avgS,retrab,retrabPct:mine.length?Math.round((retrab/mine.length)*100):0};
  }),[resp,respD,respW]);

  const bySpeed  =[...lbStats].filter(s=>s.total>0).sort((a,b)=>a.avgSecs-b.avgSecs);
  const byDay    =[...lbStats].sort((a,b)=>b.totalDay-a.totalDay);
  const byWeek   =[...lbStats].sort((a,b)=>b.totalWeek-a.totalWeek);
  const byQuality=[...lbStats].filter(s=>s.total>0).sort((a,b)=>a.retrabPct-b.retrabPct);

  const topCell =CELULAS.reduce((mx,c)=>{const n=inP.filter(t=>t.celula===c).length;return n>mx.n?{c,n}:mx;},{c:"—",n:0});

  return(<div className="analytics">
    <div className="an-top">
      <div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap"}}>
        <span className="an-title">ANALYTICS — {SYNC_EMAIL}</span>
        <div className="an-stabs">
          {[["overview","RESUMEN"],["leaderboard","🏆 LEADERBOARD"],["historial","📋 HISTORIAL"]].map(([k,l])=>(
            <button key={k} className={`astab${section===k?" on":""}`} onClick={()=>setSection(k)}>{l}</button>
          ))}
        </div>
      </div>
      {section!=="historial"&&<div className="ptabs">
        {[["day","HOY"],["week","SEMANA"],["month","MES"],["all","TODO"]].map(([k,l])=>(
          <button key={k} className={`ptab${period===k?" on":""}`} onClick={()=>setPeriod(k)}>{l}</button>
        ))}
      </div>}
    </div>

    {/* KPIs */}
    <div className="kpi-row">
      <div className="kpi"><div className="kpi-val" style={{color:"var(--accent)"}}>{inP.length}</div><div className="kpi-lbl">SOLICITUDES</div><div className="kpi-sub">{resp.length} respondidas</div></div>
      <div className="kpi"><div className="kpi-val" style={{color:avgSecs<=SLA_IDEAL?"var(--green)":avgSecs<=SLA_MAX?"var(--yellow)":"var(--red)"}}>{(avgSecs/60).toFixed(1)}<span style={{fontSize:12}}>m</span></div><div className="kpi-lbl">T. RESP. PROM.</div><div className="kpi-sub">Ideal &lt;5m · Máx 25m</div></div>
      <div className="kpi"><div className="kpi-val" style={{color:"var(--green)"}}>{resp.length>0?Math.round((withinMax/resp.length)*100):0}<span style={{fontSize:12}}>%</span></div><div className="kpi-lbl">CUMPLIMIENTO SLA</div><div className="kpi-sub">{overMax} fuera de SLA</div></div>
      <div className="kpi"><div className="kpi-val">{topCell.c}</div><div className="kpi-lbl">CÉLULA MÁS ACTIVA</div><div className="kpi-sub">{topCell.n} tickets</div></div>
    </div>

    {section==="overview"&&<div className="an-grid">
      <div className="an-card full">
        <div className="an-card-title">TENDENCIA — ÚLTIMOS 7 DÍAS</div>
        <div className="sparkline">{sparkData.map((d,i)=><div key={i} className="spark-bar" style={{height:`${Math.max(4,(d.val/sparkMax)*34)}px`,background:`rgba(245,158,11,${0.25+0.75*(d.val/sparkMax)})`}}/>)}</div>
        <div className="spark-labels">{sparkData.map((d,i)=><span key={i} className="spark-lbl">{d.label}</span>)}</div>
      </div>
      <div className="an-card"><div className="an-card-title">POR CÉLULA</div><BarChart data={byCelula}/></div>
      <div className="an-card"><div className="an-card-title">POR GESTOR</div>{byAgent.length>0?<BarChart data={byAgent}/>:<div style={{fontSize:10,color:"var(--mu2)"}}>Sin datos</div>}</div>
      <div className="an-card"><div className="an-card-title">TIEMPO DE RESPUESTA</div><Gauge avgSecs={avgSecs} withinIdeal={withinIdeal} withinMax={withinMax} overMax={overMax}/></div>
      <div className="an-card"><div className="an-card-title">POR TIPO DE SOLICITUD</div><BarChart data={byTipo}/></div>
      <div className="an-card full"><div className="an-card-title">TOP CLIENTES</div><BarChart data={byCliente}/></div>
    </div>}

    {section==="leaderboard"&&(<div>
      <div className="an-stabs" style={{marginBottom:14}}>
        {[["speed","⚡ Más Rápido"],["day","📅 Hoy"],["week","📆 Semana"],["quality","✓ Menos Retrabajos"]].map(([k,l])=>(
          <button key={k} className={`astab${lbMetric===k?" on":""}`} onClick={()=>setLbMetric(k)}>{l}</button>
        ))}
      </div>

      {lbMetric==="speed"&&(<div className="an-grid">
        <div className="an-card full">
          <div className="an-card-title">🏆 PODIO — VELOCIDAD DE RESPUESTA</div>
          {bySpeed.length>=2?(
            <div style={{display:"flex",gap:14,alignItems:"flex-end",justifyContent:"center",paddingBottom:8}}>
              {[1,0,2].map(pos=>{const ag=bySpeed[pos];if(!ag)return null;const hs=[100,128,78];
                return(<div key={ag.id} style={{display:"flex",flexDirection:"column",alignItems:"center",gap:5,flex:1,maxWidth:110}}>
                  {pos===0&&<div style={{fontSize:18}}>👑</div>}
                  <div className="av-lg" style={{background:ag.color}}>{ag.initials}</div>
                  <div style={{fontSize:10,fontWeight:600,textAlign:"center"}}>{ag.name.split(" ")[0]}</div>
                  <div style={{fontFamily:"var(--mono)",fontSize:8,color:"var(--mu2)"}}>{ag.celula}</div>
                  <div style={{height:hs[pos],width:"100%",background:`${RANK_COLORS[pos]}18`,borderRadius:"6px 6px 0 0",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:2,border:`1px solid ${RANK_COLORS[pos]}44`,borderBottom:"none"}}>
                    <div style={{fontFamily:"var(--mono)",fontSize:pos===0?19:14,fontWeight:600,color:RANK_COLORS[pos]}}>{ag.avgSecs<99999?`${(ag.avgSecs/60).toFixed(1)}m`:"—"}</div>
                    <div style={{fontFamily:"var(--mono)",fontSize:7,color:"var(--mu2)"}}>promedio</div>
                    <div style={{fontSize:11}}>{MEDALS[pos]}</div>
                  </div>
                </div>);
              })}
            </div>
          ):<div style={{textAlign:"center",padding:20,color:"var(--mu2)",fontFamily:"var(--mono)",fontSize:10}}>Sin datos suficientes para este período</div>}
        </div>
        <div className="an-card full"><div className="an-card-title">RANKING COMPLETO — VELOCIDAD</div>
          <LbTable sorted={bySpeed} valFn={ag=>ag.avgSecs<99999?`${(ag.avgSecs/60).toFixed(1)}m`:"—"} colorFn={(ag,i)=>i===0?"var(--gold)":ag.avgSecs<=SLA_IDEAL?"var(--green)":ag.avgSecs<=SLA_MAX?"var(--yellow)":"var(--red)"} sub="promedio"/>
        </div>
      </div>)}

      {lbMetric==="day"&&<div className="an-card full"><div className="an-card-title">📅 RESPONDIDAS HOY</div><LbTable sorted={byDay} valFn={ag=>`${ag.totalDay}`} colorFn={(_,i)=>i<3?RANK_COLORS[i]:"var(--mu2)"} sub="hoy"/></div>}
      {lbMetric==="week"&&<div className="an-card full"><div className="an-card-title">📆 RESPONDIDAS ESTA SEMANA</div><LbTable sorted={byWeek} valFn={ag=>`${ag.totalWeek}`} colorFn={(_,i)=>i<3?RANK_COLORS[i]:"var(--mu2)"} sub="esta semana"/></div>}
      {lbMetric==="quality"&&(<div className="an-grid">
        <div className="an-card full">
          <div className="an-card-title">✓ CALIDAD — MENOS RETRABAJOS</div>
          <div style={{fontSize:9,color:"var(--mu2)",fontFamily:"var(--mono)",marginBottom:12,padding:"5px 9px",background:"var(--s2)",borderRadius:5,borderLeft:"2px solid var(--accent)"}}>Retrabajo = corrección solicitada por el cliente después de emitir la carta porte.</div>
          <LbTable sorted={byQuality} valFn={ag=>`${ag.retrabPct}%`} colorFn={ag=>ag.retrabPct===0?"var(--green)":ag.retrabPct<15?"var(--yellow)":"var(--red)"} sub="retrabajos"/>
        </div>
        <div className="an-card full"><div className="an-card-title">DETALLE DE RETRABAJOS</div>
          <BarChart data={byQuality.map(ag=>({label:ag.name.split(" ")[0],val:ag.retrab,color:ag.retrabPct===0?"var(--green)":ag.retrabPct<15?"var(--yellow)":"var(--red)"}))}/>
        </div>
      </div>)}
    </div>)}

    {section==="historial"&&<HistorialInline tickets={tickets}/>}
  </div>);
}

// ─── Historial inline (in analytics) ─────────────────────────────────────────
function HistorialInline({tickets}){
  const [search,setSearch]=useState("");
  const [fAgent,setFAgent]=useState("todos");
  const [fCelula,setFCelula]=useState("todas");
  const [detailId,setDetailId]=useState(null);
  const closed=useMemo(()=>tickets.filter(t=>t.status==="respondido"),[tickets]);
  const filtered=useMemo(()=>closed.filter(t=>{
    const q=search.toLowerCase();
    return(!q||(t.subject||"").toLowerCase().includes(q)||(t.empresa_solicitante||"").toLowerCase().includes(q)||(t.id||"").toLowerCase().includes(q))
      &&(fAgent==="todos"||t.assignedTo===fAgent)&&(fCelula==="todas"||t.celula===fCelula);
  }).sort((a,b)=>new Date(b.respondedAt)-new Date(a.respondedAt)),[closed,search,fAgent,fCelula]);
  const detail=detailId?tickets.find(t=>t.id===detailId):null;
  const rc=s=>s<=SLA_IDEAL?"resp-fast":s<=SLA_MAX?"resp-ok":"resp-slow";
  const rl=s=>(s<=SLA_IDEAL?"✓ ":s<=SLA_MAX?"⏱ ":"⚠ ")+fmtMin(s);
  return(<div>
    <div style={{display:"flex",gap:6,marginBottom:12,flexWrap:"wrap"}}>
      <input className="hist-search" style={{maxWidth:240}} placeholder="Buscar..." value={search} onChange={e=>setSearch(e.target.value)}/>
      <select className="hselect" value={fAgent} onChange={e=>setFAgent(e.target.value)}>
        <option value="todos">Todos los gestores</option>
        {TEAM_INIT.map(a=><option key={a.id} value={a.id}>{a.name.split(" ")[0]}</option>)}
      </select>
      <select className="hselect" value={fCelula} onChange={e=>setFCelula(e.target.value)}>
        <option value="todas">Todas las células</option>
        {CELULAS.map(c=><option key={c} value={c}>{c}</option>)}
      </select>
      <span style={{fontFamily:"var(--mono)",fontSize:9,color:"var(--mu2)",alignSelf:"center"}}>{filtered.length} registros</span>
    </div>
    <div style={{display:"flex",flexDirection:"column",gap:5,maxHeight:400,overflowY:"auto"}}>
      {filtered.map(t=>{
        const ag=t.assignedTo?TEAM_INIT.find(a=>a.id===t.assignedTo):null;
        const rs=t.respondedAt?Math.floor((new Date(t.respondedAt)-new Date(t.date))/1000):0;
        const cColor=CELULA_COLOR[t.celula]||"var(--mu2)";
        return(<div key={t.id} className={`hcard ${t.prioridad[0]}${detailId===t.id?" sel":""}`} onClick={()=>setDetailId(detailId===t.id?null:t.id)}>
          <div className="hcard-top">
            <span className="hcard-id">{t.id}</span>
            <span className={`chip cp-${t.prioridad[0]}`}>{t.prioridad}</span>
            {t.celula&&<span className="chip" style={{background:`${cColor}22`,color:cColor}}>{t.celula}</span>}
            <span className={`resp-badge ${rc(rs)}`}>{rl(rs)}</span>
            {t.retrabajo&&<span className="retrabajo-badge">↩ RETRABAJO</span>}
          </div>
          <div className="hcard-sub">{t.subject}</div>
          <div className="hcard-meta">
            <span>🏢 {t.empresa_solicitante||"—"}</span>
            {ag&&<span style={{color:ag.color}}>👤 {ag.name.split(" ")[0]}</span>}
            <span>📥 {fmtDateShort(t.inboxAt||t.date)}</span>
            <span>✅ {fmtDateShort(t.respondedAt)}</span>
            <span>✉ {t.closedVia||"manual"}</span>
          </div>
        </div>);
      })}
    </div>
    {detail&&(()=>{
      const ag=detail.assignedTo?TEAM_INIT.find(a=>a.id===detail.assignedTo):null;
      const rs=detail.respondedAt?Math.floor((new Date(detail.respondedAt)-new Date(detail.date))/1000):0;
      return(<div className="ov" onClick={()=>setDetailId(null)}>
        <div className="mo" style={{maxWidth:460,width:"90%",maxHeight:"80vh",overflowY:"auto"}} onClick={e=>e.stopPropagation()}>
          <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:12}}>
            <div style={{flex:1}}>
              <div style={{display:"flex",gap:5,marginBottom:6,flexWrap:"wrap"}}>
                <span className={`chip cp-${detail.prioridad[0]}`}>{detail.prioridad}</span>
                <span className="chip cs-r">✓ RESPONDIDO</span>
                {detail.retrabajo&&<span className="retrabajo-badge">↩ RETRABAJO</span>}
                <span style={{fontFamily:"var(--mono)",fontSize:7,color:"var(--mu2)"}}>{detail.id}</span>
              </div>
              <div style={{fontSize:13,fontWeight:700,lineHeight:1.4,marginBottom:3}}>{detail.subject}</div>
              <div style={{fontSize:10,color:"var(--mu2)"}}>{detail.from}</div>
              <div style={{fontFamily:"var(--mono)",fontSize:9,color:"var(--blue)",marginTop:2}}>📥 Inbox: {fmtDate(detail.inboxAt||detail.date)}</div>
            </div>
            <button className="btn" style={{marginLeft:10,flexShrink:0}} onClick={()=>setDetailId(null)}>✕</button>
          </div>
          <div style={{fontFamily:"var(--mono)",fontSize:7,letterSpacing:2,color:"var(--mu2)",marginBottom:6}}>LÍNEA DE TIEMPO</div>
          <div className="timeline">
            <div className="tl-step"><div className="tl-dot" style={{borderColor:"var(--blue)",background:"rgba(59,130,246,.2)"}}/><div><div className="tl-lbl">📥 Correo en inbox</div><div className="tl-time">{fmtDate(detail.inboxAt||detail.date)}</div></div></div>
            {ag&&<div className="tl-step"><div className="tl-dot" style={{borderColor:"var(--yellow)",background:"rgba(234,179,8,.2)"}}/><div><div className="tl-lbl">👤 Asignado a {ag.name}</div><div className="tl-time">{ag.celula}</div></div></div>}
            <div className="tl-step"><div className="tl-dot" style={{borderColor:"var(--green)",background:"rgba(34,197,94,.2)"}}/><div><div className="tl-lbl">✅ Respondido</div><div className="tl-time">{fmtDate(detail.respondedAt)} · {fmtMin(rs)} · vía {detail.closedVia||"manual"}</div></div></div>
          </div>
          <div className="dg" style={{marginTop:10}}>
            {[["Empresa",detail.empresa_solicitante],["Gestor",ag?.name],["Tipo",detail.tipo_solicitud],["Célula",detail.celula],["Origen",detail.origen],["Destino",detail.destino],["Mercancía",detail.tipo_mercancia],["Peso",detail.peso_kg?`${detail.peso_kg} kg`:null],["No. Económico",detail.numero_economico],["Operador",detail.operador]].map(([l,v])=>(
              <div key={l} className="dc"><div className="dc-l">{l}</div><div className="dc-v">{v||"—"}</div></div>
            ))}
          </div>
          <div style={{fontFamily:"var(--mono)",fontSize:7,letterSpacing:2,color:"var(--mu2)",margin:"10px 0 5px"}}>CORREO ORIGINAL</div>
          <div className="epre">{detail.body}</div>
        </div>
      </div>);
    })()}
  </div>);
}

// ─── Cartas Cerradas Tab ──────────────────────────────────────────────────────
function ClosedPanel({tickets,onReopen}){
  const [search,setSearch]=useState("");
  const [fAgent,setFAgent]=useState("todos");
  const [fCelula,setFCelula]=useState("todas");
  const [fPeriod,setFPeriod]=useState("all");
  const [selId,setSelId]=useState(null);
  const [toast,setToast]=useState(null);

  const closed=useMemo(()=>tickets.filter(t=>t.status==="respondido"),[tickets]);
  const filtered=useMemo(()=>closed.filter(t=>{
    const q=search.toLowerCase();
    return(!q||(t.subject||"").toLowerCase().includes(q)||(t.empresa_solicitante||"").toLowerCase().includes(q)||(t.id||"").toLowerCase().includes(q)||(t.from||"").toLowerCase().includes(q)||(t.assignedTo&&TEAM_INIT.find(a=>a.id===t.assignedTo)?.name.toLowerCase().includes(q)))
      &&(fAgent==="todos"||t.assignedTo===fAgent)&&(fCelula==="todas"||t.celula===fCelula)&&inPeriod(t.date,fPeriod);
  }).sort((a,b)=>new Date(b.respondedAt)-new Date(a.respondedAt)),[closed,search,fAgent,fCelula,fPeriod]);

  const sel=selId?tickets.find(t=>t.id===selId):null;
  const selAg=sel?.assignedTo?TEAM_INIT.find(a=>a.id===sel.assignedTo):null;
  const rs=sel?.respondedAt?Math.floor((new Date(sel.respondedAt)-new Date(sel.date))/1000):0;
  const rc=s=>s<=SLA_IDEAL?"resp-fast":s<=SLA_MAX?"resp-ok":"resp-slow";
  const rl=s=>(s<=SLA_IDEAL?"✓ ":s<=SLA_MAX?"⏱ ":"⚠ ")+fmtMin(s);

  const handleReopen=()=>{if(!sel)return;onReopen(sel.id);setToast(`↩ ${sel.id} regresado al hub`);setSelId(null);setTimeout(()=>setToast(null),3500);};

  return(<div className="closed-page">
    <div className="closed-list-wrap">
      <div className="closed-filters">
        <input className="hist-search" placeholder="Buscar ID, cliente, gestor, asunto..." value={search} onChange={e=>setSearch(e.target.value)}/>
        <select className="hselect" value={fAgent} onChange={e=>setFAgent(e.target.value)}>
          <option value="todos">Todos los gestores</option>
          {TEAM_INIT.map(a=><option key={a.id} value={a.id}>{a.name.split(" ")[0]}</option>)}
        </select>
        <select className="hselect" value={fCelula} onChange={e=>setFCelula(e.target.value)}>
          <option value="todas">Todas las células</option>
          {CELULAS.map(c=><option key={c} value={c}>{c}</option>)}
        </select>
        <select className="hselect" value={fPeriod} onChange={e=>setFPeriod(e.target.value)}>
          <option value="all">Todo el tiempo</option>
          <option value="day">Hoy</option>
          <option value="week">Esta semana</option>
          <option value="month">Este mes</option>
        </select>
        <span style={{fontFamily:"var(--mono)",fontSize:9,color:"var(--mu2)",whiteSpace:"nowrap"}}>{filtered.length} cartas</span>
      </div>
      <div className="closed-list">
        {filtered.length===0&&<div style={{textAlign:"center",padding:40,color:"var(--mu2)"}}>
          <div style={{fontSize:28,opacity:.1,marginBottom:8}}>📭</div>
          <div style={{fontFamily:"var(--mono)",fontSize:9,letterSpacing:2}}>SIN RESULTADOS</div>
        </div>}
        {filtered.map(t=>{
          const ag=t.assignedTo?TEAM_INIT.find(a=>a.id===t.assignedTo):null;
          const respSecs=t.respondedAt?Math.floor((new Date(t.respondedAt)-new Date(t.date))/1000):0;
          const cColor=CELULA_COLOR[t.celula]||"var(--mu2)";
          return(<div key={t.id} className={`hcard ${t.prioridad[0]}${selId===t.id?" sel":""}`} onClick={()=>setSelId(selId===t.id?null:t.id)}>
            <div className="hcard-top">
              <span className="hcard-id">{t.id}</span>
              <span className={`chip cp-${t.prioridad[0]}`}>{t.prioridad}</span>
              {t.celula&&<span className="chip" style={{background:`${cColor}22`,color:cColor}}>{t.celula}</span>}
              <span className={`resp-badge ${rc(respSecs)}`}>{rl(respSecs)}</span>
              {t.retrabajo&&<span className="retrabajo-badge">↩ RETRABAJO</span>}
            </div>
            <div className="hcard-sub">{t.subject}</div>
            <div className="hcard-meta">
              <span>🏢 {t.empresa_solicitante||"—"}</span>
              {ag&&<span style={{color:ag.color}}>👤 {ag.name.split(" ")[0]}</span>}
              <span>📥 {fmtDateShort(t.inboxAt||t.date)}</span>
              <span>✅ {fmtDateShort(t.respondedAt)}</span>
              <span>✉ {t.closedVia||"manual"}</span>
            </div>
          </div>);
        })}
      </div>
    </div>
    {/* Side detail */}
    <div className="closed-detail">
      {!sel?(<div className="cd-empty"><div className="cd-empty-ico">📋</div><div className="cd-empty-txt">SELECCIONA UNA CARTA</div></div>):(
        <>
          <div className="cd-header">
            <div style={{display:"flex",gap:5,marginBottom:5,flexWrap:"wrap"}}>
              <span className={`chip cp-${sel.prioridad[0]}`}>{sel.prioridad}</span>
              <span className="chip cs-r">✓ CERRADA</span>
              {sel.retrabajo&&<span className="retrabajo-badge">↩ RETRABAJO</span>}
              <span style={{fontFamily:"var(--mono)",fontSize:7,color:"var(--mu2)"}}>{sel.id}</span>
            </div>
            <div style={{fontSize:12,fontWeight:700,lineHeight:1.35,marginBottom:3}}>{sel.subject}</div>
            <div style={{fontSize:10,color:"var(--mu2)",marginBottom:2}}>{sel.from} · {sel.from_email}</div>
            <div style={{fontFamily:"var(--mono)",fontSize:9,color:"var(--blue)"}}>📥 Entró al inbox: {fmtDate(sel.inboxAt||sel.date)}</div>
            {sel.closedVia&&<div className="closed-via">✓ Cerrado vía {sel.closedVia}</div>}
          </div>
          <div className="cd-body">
            <div className="slbl">LÍNEA DE TIEMPO</div>
            <div className="timeline">
              <div className="tl-step"><div className="tl-dot" style={{borderColor:"var(--blue)",background:"rgba(59,130,246,.2)"}}/><div className="tl-content"><div className="tl-lbl">📥 Correo en inbox</div><div className="tl-time">{fmtDate(sel.inboxAt||sel.date)}</div></div></div>
              {selAg&&<div className="tl-step"><div className="tl-dot" style={{borderColor:"var(--yellow)",background:"rgba(234,179,8,.2)"}}/><div className="tl-content"><div className="tl-lbl">👤 {selAg.name}</div><div className="tl-time">{selAg.celula} · {selAg.role}</div></div></div>}
              <div className="tl-step"><div className="tl-dot" style={{borderColor:"var(--green)",background:"rgba(34,197,94,.2)"}}/><div className="tl-content"><div className="tl-lbl">✅ Respondida</div><div className="tl-time">{fmtDate(sel.respondedAt)} · {fmtMin(rs)} total · vía {sel.closedVia||"manual"}</div></div></div>
            </div>
            <div className="slbl">DATOS</div>
            <div className="dg">
              {[["Empresa",sel.empresa_solicitante],["Gestor",selAg?.name],["Tipo",sel.tipo_solicitud],["Célula",sel.celula],["Origen",sel.origen],["Destino",sel.destino],["Mercancía",sel.tipo_mercancia],["Peso",sel.peso_kg?`${sel.peso_kg} kg`:null],["No. Económico",sel.numero_economico],["Operador",sel.operador]].map(([l,v])=>(
                <div key={l} className="dc"><div className="dc-l">{l}</div><div className="dc-v">{v||"—"}</div></div>
              ))}
            </div>
            <div className="slbl">CORREO ORIGINAL</div>
            <div className="epre">{sel.body}</div>
          </div>
          <div className="cd-footer">
            <button className="reopen-btn" onClick={handleReopen}>↩ Regresar al Hub</button>
            <button className="btn" onClick={()=>setSelId(null)}>✕</button>
          </div>
        </>
      )}
    </div>
    {toast&&<div className="toast">{toast}</div>}
  </div>);
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App(){
  const [tickets,setTickets]   = useState(seed);
  const [team,setTeam]         = useState(TEAM_INIT);
  const [avail,setAvail]       = useState(Object.fromEntries(TEAM_INIT.map(a=>[a.id,true])));
  const [tab,setTab]           = useState("hub");
  const [selected,setSelected] = useState(null);
  const [sort,setSort]         = useState("prioridad");
  const [fAgent,setFAgent]     = useState("todos");
  const [sideFilter,setSide]   = useState(null);
  const [assignModal,setAModal]= useState(null);
  const [,setTick]             = useState(0);
  const [syncInterval,setSyncI]= useState(DEFAULT_SYNC);
  const [lastSync,setLastSync] = useState(null);
  const [loading,setLoading]   = useState(false);
  const [loadMsg,setLoadMsg]   = useState("");

  useEffect(()=>{const id=setInterval(()=>setTick(t=>t+1),1000);return()=>clearInterval(id);},[]);

  const shift      = getCurrentShift();
  const isAuto     = SHIFT_RULES[shift].auto;
  const shiftColor = SHIFT_COLOR[shift];

  const activeTeam = team.filter(a=>a.shifts.includes(shift)&&avail[a.id]);
  const agentOpen  = id=>tickets.filter(t=>t.assignedTo===id&&t.status!=="respondido");
  const agentLoad  = id=>agentOpen(id).length;
  const bestAgent  = ()=>[...activeTeam].sort((a,b)=>agentLoad(a.id)-agentLoad(b.id))[0];

  const autoAssign = tid=>{ if(!isAuto)return; const ag=bestAgent();if(!ag)return; setTickets(ts=>ts.map(t=>t.id===tid?{...t,assignedTo:ag.id,status:"en_proceso"}:t)); };
  const takeTicket = tid=>{ setTickets(ts=>ts.map(t=>t.id===tid?{...t,assignedTo:team[0].id,status:"en_proceso"}:t)); };
  const assignTo   = (tid,aid)=>{ setTickets(ts=>ts.map(t=>t.id===tid?{...t,assignedTo:aid,status:aid?(t.status==="abierto"?"en_proceso":t.status):"abierto"}:t)); setAModal(null); };
  const markDone   = tid=>setTickets(ts=>ts.map(t=>t.id===tid&&t.status!=="respondido"?{...t,status:"respondido",respondedAt:new Date().toISOString(),closedVia:"manual"}:t));
  const reopenT    = tid=>{ setTickets(ts=>ts.map(t=>t.id===tid?{...t,status:"abierto",respondedAt:null,closedVia:null,assignedTo:null}:t)); setTab("hub"); };
  const updateAvail= id=>setAvail(av=>({...av,[id]:!av[id]}));

  const doSync = useCallback(async()=>{
    if(loading)return;
    setLoading(true);setLoadMsg(`Leyendo ${SYNC_EMAIL}...`);
    await new Promise(r=>setTimeout(r,900));
    setLoadMsg("Extrayendo datos con IA...");
    await new Promise(r=>setTimeout(r,1300));
    setTickets(ts=>ts.map(t=>t.id==="CP-002"&&t.status==="en_proceso"?{...t,status:"respondido",respondedAt:new Date().toISOString(),closedVia:"correo automático",retrabajo:false}:t));
    setLoadMsg("✓ Sync completo");
    setLastSync(Date.now());
    await new Promise(r=>setTimeout(r,700));
    setLoading(false);
  },[loading]);

  const openT=tickets.filter(t=>!t.id.startsWith("CP-H")&&t.status!=="respondido");
  const visibleT=tickets
    .filter(t=>!t.id.startsWith("CP-H"))
    .filter(t=>fAgent==="todos"||t.assignedTo===fAgent)
    .filter(t=>!sideFilter||t.assignedTo===sideFilter)
    .sort((a,b)=>{
      if(sort==="prioridad") return (PRIO_ORDER[a.prioridad]??9)-(PRIO_ORDER[b.prioridad]??9);
      if(sort==="inbox")     return new Date(a.inboxAt||a.date)-new Date(b.inboxAt||b.date);
      return new Date(a.date)-new Date(b.date);
    });

  const sel     = selected?tickets.find(t=>t.id===selected):null;
  const selAgent= sel?.assignedTo?team.find(a=>a.id===sel.assignedTo):null;
  const selE    = sel?elapsedSec(sel.date):0;
  const overSla = openT.filter(t=>elapsedSec(t.date)>SLA_MAX).length;
  const inRisk  = openT.filter(t=>elapsedSec(t.date)>SLA_IDEAL&&elapsedSec(t.date)<=SLA_MAX).length;
  const onTime  = openT.filter(t=>elapsedSec(t.date)<=SLA_IDEAL).length;
  const closedN = tickets.filter(t=>t.status==="respondido").length;

  return(<>
    <style>{CSS}</style>
    <div className="app">

      {/* TOPBAR */}
      <div className="tb">
        <span className="logo">▸ MILLER FREIGHT / CP</span>
        <div className="tb-stats">
          {[[overSla,"var(--red)","VENCIDOS"],[inRisk,"var(--yellow)","EN RIESGO"],[onTime,"var(--green)","A TIEMPO"],[openT.length,"var(--tx)","ABIERTOS"]].map(([v,c,l])=>(
            <div key={l} className="ts"><span className="ts-v" style={{color:c}}>{v}</span><span className="ts-l">{l}</span></div>
          ))}
        </div>
        <div className="tb-r">
          <div className="sync-email">📧 {SYNC_EMAIL}</div>
          <select className="sync-interval-select" value={syncInterval} onChange={e=>setSyncI(Number(e.target.value))}>
            {SYNC_OPTIONS.map(m=><option key={m} value={m}>/{m}min</option>)}
          </select>
          <SyncTimer intervalMin={syncInterval} lastSync={lastSync} onSync={doSync} loading={loading} loadMsg={loadMsg}/>
          <div className="shift-badge" style={{borderColor:`${shiftColor}44`,background:`${shiftColor}10`,color:shiftColor}}>
            <div className="blink" style={{width:5,height:5,borderRadius:"50%",background:shiftColor}}/>
            {SHIFT_RULES[shift].label}
            <span style={{color:isAuto?"var(--green)":"var(--yellow)",marginLeft:2}}>{isAuto?"AUTO":"MANUAL"}</span>
          </div>
          <button className="btn p" onClick={doSync} disabled={loading}>{loading?<span className="sp">↻</span>:"↻"}</button>
        </div>
      </div>

      {/* TABS */}
      <div className="tabs">
        <div className={`tab${tab==="hub"?" on":""}`} onClick={()=>setTab("hub")}>
          HUB DE TICKETS
          {openT.filter(t=>t.status==="abierto").length>0&&<span className="tbadge">{openT.filter(t=>t.status==="abierto").length}</span>}
        </div>
        <div className={`tab${tab==="cerradas"?" on":""}`} onClick={()=>setTab("cerradas")}>
          CARTAS CERRADAS<span className="tbadge g">{closedN}</span>
        </div>
        <div className={`tab${tab==="analytics"?" on":""}`} onClick={()=>setTab("analytics")}>
          ANALYTICS & LEADERBOARD
        </div>
      </div>

      {/* CONTENT */}
      {tab==="cerradas"?<ClosedPanel tickets={tickets} onReopen={reopenT}/>:
       tab==="analytics"?<Analytics tickets={tickets}/>:(

        <div className="body">
          {/* TEAM SIDEBAR */}
          <div className="team">
            <div className="p-title">EQUIPO · {SHIFT_RULES[shift].label.toUpperCase()}</div>
            {!isAuto&&<div style={{marginBottom:7,padding:"7px 9px",borderRadius:5,borderLeft:`2px solid ${shiftColor}`,background:`${shiftColor}08`,fontSize:9,color:"var(--mu2)"}}>
              <span style={{color:shiftColor,fontFamily:"var(--mono)",fontWeight:600,fontSize:8}}>MODO MANUAL</span><br/>Usa «Tómalo tú» en cada ticket.
            </div>}
            <button className="btn" style={{width:"100%",justifyContent:"center",marginBottom:7,fontSize:8}} onClick={()=>setSide(null)}>{sideFilter?"← TODOS":"VISTA GLOBAL"}</button>
            {team.map(ag=>{
              const load=agentLoad(ag.id),open=agentOpen(ag.id);
              const pct=Math.min(100,(load/4)*100);
              const lc=pct>75?"var(--red)":pct>50?"var(--yellow)":"var(--green)";
              const cColor=CELULA_COLOR[ag.celula]||"var(--mu2)";
              const onDuty=ag.shifts.includes(shift)&&avail[ag.id];
              return(<div key={ag.id} className={`ac${sideFilter===ag.id?" sel":""}${!onDuty?" offline":""}`} onClick={()=>setSide(sideFilter===ag.id?null:ag.id)}>
                <div className="ac-top">
                  <div style={{position:"relative"}}>
                    <div className="av" style={{background:ag.color}}>{ag.initials}</div>
                    <div style={{position:"absolute",bottom:0,right:0,width:7,height:7,borderRadius:"50%",border:"1.5px solid var(--s2)",background:onDuty?"var(--green)":"var(--mu)",boxShadow:onDuty?"0 0 4px var(--green)":"none"}}/>
                  </div>
                  <div className="ai"><div className="an">{ag.name}</div><div className="ar">{ag.role}</div></div>
                </div>
                <span className="cpill" style={{background:`${cColor}22`,color:cColor}}>{ag.celula}</span>
                <div className="avail-row">
                  <span className="avail-label">{avail[ag.id]?"Disponible":"No disponible"}</span>
                  <label className="toggle" onClick={e=>e.stopPropagation()}>
                    <input type="checkbox" checked={!!avail[ag.id]} onChange={()=>updateAvail(ag.id)}/>
                    <div className="toggle-track"/><div className="toggle-thumb"/>
                  </label>
                </div>
                <div className="lb-r"><span>Carga</span><span style={{color:lc}}>{load}/4</span></div>
                <div className="lb"><div className="lf" style={{width:`${pct}%`,background:lc}}/></div>
                {open.length>0&&<div className="mt">{open.slice(0,3).map(t=>(
                  <div key={t.id} className="mt-item" onClick={e=>{e.stopPropagation();setSelected(t.id)}}>
                    <span>{t.id}</span>
                    <div className="mt-dot" style={{background:t.prioridad==="CRÍTICA"?"var(--red)":t.prioridad==="ALTA"?"var(--yellow)":t.prioridad==="MEDIA"?"var(--blue)":"var(--mu)"}}/>
                  </div>
                ))}</div>}
              </div>);
            })}
          </div>

          {/* TICKET LIST */}
          <div className="tl">
            <div className="tl-hd">
              <span className="tl-title">{visibleT.length} TICKETS{sideFilter?` · ${team.find(a=>a.id===sideFilter)?.name.split(" ")[0].toUpperCase()}`:""}</span>
              <div className="tl-filters">
                <select className="f-select" value={fAgent} onChange={e=>setFAgent(e.target.value)}>
                  <option value="todos">Todos</option>
                  {TEAM_INIT.map(a=><option key={a.id} value={a.id}>{a.name.split(" ")[0]}</option>)}
                </select>
                {["prioridad","tiempo","inbox"].map(s=>(
                  <button key={s} className={`sb-btn${sort===s?" act":""}`} onClick={()=>setSort(s)}>
                    {s==="prioridad"?"Prioridad":s==="tiempo"?"Tiempo":"Entrada"}
                  </button>
                ))}
              </div>
            </div>
            {visibleT.map(t=>{
              const e=elapsedSec(t.date),ag=t.assignedTo?team.find(a=>a.id===t.assignedTo):null,pk=t.prioridad[0],cColor=CELULA_COLOR[t.celula]||"var(--mu2)";
              return(<div key={t.id} className={`tc ${pk}${selected===t.id?" sel":""}`} onClick={()=>setSelected(t.id)}>
                <div className="tc-top">
                  <span className="tc-id">{t.id}</span>
                  <span className={`chip cp-${pk}`}>{t.prioridad}</span>
                  <span className={`chip ${t.status==="abierto"?"cs-a":t.status==="en_proceso"?"cs-e":"cs-r"}`}>{t.status==="abierto"?"ABIERTO":t.status==="en_proceso"?"EN PROCESO":"✓ RESP."}</span>
                  {t.celula&&<span className="chip" style={{background:`${cColor}22`,color:cColor}}>{t.celula}</span>}
                </div>
                <div className="tc-sub">{t.subject}</div>
                <div className="tc-from">
                  <span>{t.from}</span>
                  <span className="inbox-time">📥 {fmtDateShort(t.inboxAt||t.date)}</span>
                </div>
                <SlaInline t={t} e={e}/>
                <div className="tc-bot">
                  {t.status!=="respondido"&&!t.assignedTo&&!isAuto?(
                    <button className="take-btn" style={{borderColor:shiftColor,color:shiftColor}} onClick={ev=>{ev.stopPropagation();takeTicket(t.id)}}>⚡ Tómalo tú</button>
                  ):ag?(
                    <div className="ag-mini" onClick={ev=>{ev.stopPropagation();setAModal(t.id)}}>
                      <div className="av-sm" style={{background:ag.color}}>{ag.initials}</div>
                      <span className="ag-nm">{ag.name.split(" ")[0]}</span>
                    </div>
                  ):(
                    <span className="alink" onClick={ev=>{ev.stopPropagation();setAModal(t.id)}}>+ asignar</span>
                  )}
                  <span className="route-sm">{(t.origen?.split(",")[0]??"—")} → {(t.destino?.split(",")[0]??"—")}</span>
                </div>
              </div>);
            })}
          </div>

          {/* DETAIL */}
          <div className="dp">
            {!sel?(<div className="dp-empty"><div className="dp-empty-ico">◎</div><div className="dp-empty-txt">SELECCIONA UN TICKET</div></div>):(
              <>
                <div className="dh">
                  <div className="dh-chips">
                    <span className={`chip cp-${sel.prioridad[0]}`}>{sel.prioridad}</span>
                    <span className={`chip ${sel.status==="abierto"?"cs-a":sel.status==="en_proceso"?"cs-e":"cs-r"}`}>{sel.status==="abierto"?"ABIERTO":sel.status==="en_proceso"?"EN PROCESO":"✓ RESP."}</span>
                    {sel.celula&&<span className="chip" style={{background:`${CELULA_COLOR[sel.celula]||"var(--mu2)"}22`,color:CELULA_COLOR[sel.celula]||"var(--mu2)"}}>{sel.celula}</span>}
                    <span style={{fontFamily:"var(--mono)",fontSize:7,color:"var(--mu2)"}}>{sel.id}</span>
                  </div>
                  <div className="dh-title">{sel.subject}</div>
                  <div className="dh-from">{sel.from} · {sel.from_email}</div>
                  <div className="dh-inbox">📥 Inbox: {fmtDate(sel.inboxAt||sel.date)}</div>
                  {sel.closedVia&&<div className="closed-via">✓ Cerrado vía {sel.closedVia}</div>}
                  <SlaBig t={sel} e={selE}/>
                </div>
                <div className="db">
                  <div className="slbl">RESUMEN</div>
                  <div className="dc full"><div className="dc-v" style={{fontFamily:"var(--sans)",fontSize:11,lineHeight:1.5}}>{sel.resumen}</div></div>
                  <div className="slbl">ASIGNACIÓN</div>
                  <div className="dc full" style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                    {selAgent?(<><div style={{display:"flex",alignItems:"center",gap:7}}><div className="av" style={{background:selAgent.color,width:24,height:24,fontSize:9}}>{selAgent.initials}</div><div><div className="dc-v">{selAgent.name}</div><div className="dc-l" style={{marginBottom:0}}>{selAgent.celula}</div></div></div><span className="alink" onClick={()=>setAModal(sel.id)}>cambiar</span></>):(
                      <div style={{display:"flex",gap:5,width:"100%"}}>
                        {isAuto&&<button className="btn" style={{flex:1,justifyContent:"center",fontSize:9}} onClick={()=>autoAssign(sel.id)}>⚡ Auto</button>}
                        {!isAuto&&<button className="btn p" style={{flex:1,justifyContent:"center",borderColor:shiftColor,background:`${shiftColor}18`,color:shiftColor,fontSize:9}} onClick={()=>takeTicket(sel.id)}>⚡ Tómalo tú</button>}
                        <button className="btn" style={{flex:1,justifyContent:"center",fontSize:9}} onClick={()=>setAModal(sel.id)}>Manual</button>
                      </div>
                    )}
                  </div>
                  <div className="slbl">DATOS EXTRAÍDOS</div>
                  <div className="dg">
                    {[["Empresa",sel.empresa_solicitante],["Tipo",sel.tipo_solicitud],["Origen",sel.origen],["Destino",sel.destino],["Fecha req.",sel.fecha_requerida],["Mercancía",sel.tipo_mercancia],["Peso",sel.peso_kg?`${sel.peso_kg} kg`:null],["Unidades",sel.unidades],["No. Económico",sel.numero_economico],["Operador",sel.operador],["RFC Emisor",sel.rfc_emisor],["RFC Receptor",sel.rfc_receptor]].map(([l,v])=>(
                      <div key={l} className="dc"><div className="dc-l">{l}</div><div className="dc-v">{v||"—"}</div></div>
                    ))}
                  </div>
                  <div className="slbl">CORREO ORIGINAL</div>
                  <div className="epre">{sel.body}</div>
                </div>
                <div className="df">
                  {sel.status!=="respondido"&&<button className="btn p" style={{flex:2}} onClick={()=>markDone(sel.id)}>✓ Marcar respondido</button>}
                  {sel.status==="respondido"&&<button className="btn" style={{flex:2,borderColor:"var(--yellow)",color:"var(--yellow)"}} onClick={()=>reopenT(sel.id)}>↩ Reabrir</button>}
                  <button className="btn" style={{flex:1}} onClick={()=>setAModal(sel.id)}>↔ Asignar</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>

    {/* ASSIGN MODAL */}
    {assignModal&&(()=>{
      const t=tickets.find(x=>x.id===assignModal);
      return(<div className="ov" onClick={()=>setAModal(null)}>
        <div className="mo" onClick={e=>e.stopPropagation()}>
          <div className="mo-t">ASIGNAR — {assignModal}</div>
          {team.map(ag=>{
            const load=agentLoad(ag.id),lc=load>=4?"var(--red)":load>=2?"var(--yellow)":"var(--green)";
            const onDuty=ag.shifts.includes(shift)&&avail[ag.id];
            const cColor=CELULA_COLOR[ag.celula]||"var(--mu2)";
            return(<div key={ag.id} className={`ao${t?.assignedTo===ag.id?" chosen":""}`} style={{opacity:onDuty?1:.45}} onClick={()=>assignTo(assignModal,ag.id)}>
              <div className="av" style={{background:ag.color,width:30,height:30}}>{ag.initials}</div>
              <div className="ao-i">
                <div className="ao-n">{ag.name}{!onDuty&&<span style={{fontFamily:"var(--mono)",fontSize:7,color:"var(--mu2)",marginLeft:6}}>fuera de turno</span>}</div>
                <div className="ao-m"><span style={{color:cColor}}>{ag.celula}</span> · {ag.role}</div>
              </div>
              <div className="ao-load" style={{color:lc}}>{load} tickets</div>
            </div>);
          })}
          {t?.assignedTo&&<button className="unassign" onClick={()=>assignTo(assignModal,null)}>✕ Quitar asignación</button>}
          <div className="mo-close"><button className="btn" onClick={()=>setAModal(null)}>Cancelar</button></div>
        </div>
      </div>);
    })()}
  </>);
}
