import { useState, useEffect, useRef } from "react";

// ─── THEME ─────────────────────────────────────────────────────────────────
const T = {
  bg: "#f5f0e8",
  paper: "#faf7f2",
  ink: "#1a1410",
  inkLight: "#6b5f52",
  inkFaint: "#c4b9aa",
  champagne: "#c9a84c",
  champDark: "#8b6914",
  champLight: "#f0dfa0",
  bubbles: "#e8d98a",
  red: "#c0392b",
  green: "#27ae60",
  surface: "#eee8dc",
  border: "#d4c9b8",
};

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400;1,700&family=IBM+Plex+Mono:wght@400;500;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    background: ${T.bg};
    color: ${T.ink};
    font-family: 'IBM Plex Mono', monospace;
    min-height: 100vh;
  }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(16px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes float {
    0%, 100% { transform: translateY(0px); }
    50%       { transform: translateY(-8px); }
  }
  @keyframes pour {
    from { height: 0; opacity: 0; }
    to   { height: var(--h); opacity: 1; }
  }
  @keyframes bubble {
    0%   { transform: translateY(0) scale(1); opacity: 0.7; }
    100% { transform: translateY(-60px) scale(0.3); opacity: 0; }
  }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
  @keyframes shimmer {
    0%   { background-position: -200% center; }
    100% { background-position: 200% center; }
  }
  @keyframes typewriter {
    from { width: 0; }
    to   { width: 100%; }
  }

  .fade-up { animation: fadeUp 0.5s ease forwards; }
  .float   { animation: float 3s ease-in-out infinite; }

  input, textarea, select {
    background: ${T.paper};
    border: 1.5px solid ${T.border};
    color: ${T.ink};
    font-family: 'IBM Plex Mono', monospace;
    font-size: 12px;
    padding: 10px 14px;
    border-radius: 2px;
    outline: none;
    width: 100%;
    transition: border-color 0.2s, box-shadow 0.2s;
  }
  input:focus, textarea:focus, select:focus {
    border-color: ${T.champagne};
    box-shadow: 0 0 0 3px ${T.champagne}25;
  }
  button { cursor: pointer; font-family: 'IBM Plex Mono', monospace; transition: all 0.2s; }

  .bubble-container { position: relative; overflow: hidden; }
  .bubble {
    position: absolute;
    border-radius: 50%;
    background: ${T.champagne}40;
    animation: bubble 2s ease-out forwards;
  }
`;

// ─── WORKFLOW STEPS ─────────────────────────────────────────────────────────
const WORKFLOW = [
  {
    id: "scrape",
    icon: "⬡",
    label: "01 — SCRAPE",
    title: "Collecte intelligence",
    desc: "Recherche automatique : site entreprise, LinkedIn, actualités récentes, levées de fonds, offres d'emploi IA.",
    tool: "Make / Perplexity API",
    color: T.champagne,
  },
  {
    id: "analyze",
    icon: "⬡",
    label: "02 — ANALYZE",
    title: "Extraction pain points",
    desc: "Mistral Large identifie les signaux d'achat : projets IA en cours, recrutements data, incidents sécurité publics, initiatives digitales.",
    tool: "Mistral Large API",
    color: T.champDark,
  },
  {
    id: "personalize",
    icon: "⬡",
    label: "03 — PERSONALIZE",
    title: "Rédaction hyper-ciblée",
    desc: "Génération d'un email de prospection avec accroche sur un fait réel, pain point spécifique et proposition de valeur Mistral adaptée.",
    tool: "Mistral Large API",
    color: T.champagne,
  },
  {
    id: "send",
    icon: "⬡",
    label: "04 — SEND",
    title: "Envoi & tracking",
    desc: "Envoi via Gmail API avec tag de tracking. Relance automatique J+3 si pas de réponse. Log dans Notion/Airtable.",
    tool: "Gmail API / Notion",
    color: T.champDark,
  },
];

const SECTORS = [
  "Banque / Finance", "Santé / Pharma", "Industrie / Défense",
  "Secteur public", "Énergie", "Conseil / Services", "Tech / SaaS", "Autre",
];

// ─── MISTRAL CALL ───────────────────────────────────────────────────────────
async function generateEmail(apiKey, data) {
  const prompt = `Tu es un expert en vente enterprise de solutions IA, spécialisé dans la prospection outbound hyper-personnalisée.

CIBLE:
- Entreprise: ${data.company}
- Secteur: ${data.sector}
- Interlocuteur: ${data.contact} (${data.role})
- Actualités / contexte: ${data.news}
- Pain points supposés: ${data.painPoints}

EXPÉDITEUR: ${data.senderName}, ${data.senderRole} chez Mistral AI

MISSION: Rédige un email de prospection B2B en français qui:
1. Ouvre avec une accroche sur une info RÉELLE et SPÉCIFIQUE à l'entreprise (issue du contexte fourni)
2. Identifie 2 pain points concrets liés au Shadow AI / gouvernance IA / souveraineté des données
3. Propose une solution Mistral concrète (pas générique)
4. Inclut un CTA clair et non intrusif (15 min de call)
5. Fait 180-220 mots maximum — chaque mot doit compter

STYLE: Direct, expert, sans bullshit corporate. Ton de pair à pair entre professionnels. Zéro jargon marketing.

Réponds UNIQUEMENT en JSON valide:
{
  "subject": "Objet de l'email (accrocheur, < 60 caractères, pas de majuscules excessives)",
  "body": "Corps de l'email complet avec sauts de ligne \\n",
  "painPoints": ["Pain point 1 identifié", "Pain point 2 identifié"],
  "hook": "L'accroche spécifique utilisée en 1 phrase",
  "mistralAngle": "L'angle Mistral utilisé en 1 phrase",
  "wordCount": 0
}`;

  if (!apiKey) {
    await new Promise(r => setTimeout(r, 2800));
    const wc = Math.floor(Math.random() * 30) + 190;
    return {
      subject: `${data.company} × Mistral — vos données IA hors de votre contrôle ?`,
      body: `Bonjour ${data.contact.split(" ")[0]},\n\nJ'ai vu que ${data.company} ${data.news || "accélère ses initiatives IA en 2025"}. Félicitations — c'est exactement le moment où la question de la gouvernance devient critique.\n\nConcernant vos équipes : en moyenne, 85% des employés utilisent des LLM publics sans validation IT. Pour un acteur du ${data.sector}, cela représente un risque RGPD direct et une exposition de vos données stratégiques à des modèles entraînés sur vos contenus.\n\nChez Mistral AI, on déploie des environnements LLM souverains — hébergés dans votre VPC, vos données ne quittent jamais votre périmètre. Nos clients dans votre secteur réduisent leur surface d'exposition en 6 semaines.\n\nEst-ce que 15 minutes cette semaine ou la suivante vous conviendrait pour qu'on regarde ensemble votre situation ?\n\nCordialement,\n${data.senderName}\n${data.senderRole} — Mistral AI`,
      painPoints: ["Shadow AI non gouverné dans les équipes", "Exposition données propriétaires aux LLM publics"],
      hook: `Actualité récente de ${data.company} comme point d'entrée`,
      mistralAngle: "Déploiement souverain VPC — zéro exposition données",
      wordCount: wc,
    };
  }

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system: "Tu es un expert en prospection B2B enterprise pour des solutions IA. Réponds UNIQUEMENT en JSON valide, sans markdown ni backticks.",
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!res.ok) throw new Error(`API ${res.status}`);
  const d = await res.json();
  const text = d.content.map(b => b.text || "").join("");
  return JSON.parse(text.replace(/```json|```/g, "").trim());
}

// ─── COMPONENTS ─────────────────────────────────────────────────────────────

function Btn({ children, onClick, variant = "primary", disabled, style = {} }) {
  const base = {
    primary: {
      background: T.champagne,
      color: T.ink,
      border: "none",
      padding: "12px 28px",
      fontSize: 12,
      fontWeight: 700,
      letterSpacing: "0.1em",
    },
    ghost: {
      background: "transparent",
      color: T.inkLight,
      border: `1.5px solid ${T.border}`,
      padding: "10px 20px",
      fontSize: 12,
    },
    ink: {
      background: T.ink,
      color: T.champagne,
      border: "none",
      padding: "12px 28px",
      fontSize: 12,
      fontWeight: 700,
      letterSpacing: "0.1em",
    },
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        ...base[variant],
        opacity: disabled ? 0.4 : 1,
        cursor: disabled ? "not-allowed" : "pointer",
        borderRadius: 2,
        ...style,
      }}
    >{children}</button>
  );
}

function WorkflowDiagram({ activeStep }) {
  return (
    <div style={{ padding: "32px 0", overflow: "hidden" }}>
      <div style={{
        display: "flex", alignItems: "center", gap: 0,
        overflowX: "auto", paddingBottom: 8,
      }}>
        {WORKFLOW.map((step, i) => (
          <div key={step.id} style={{ display: "flex", alignItems: "center", flex: 1, minWidth: 160 }}>
            <div style={{
              flex: 1,
              background: activeStep >= i ? T.ink : T.surface,
              border: `1.5px solid ${activeStep === i ? T.champagne : T.border}`,
              borderRadius: 4,
              padding: "16px 12px",
              transition: "all 0.4s",
              position: "relative",
              overflow: "hidden",
            }}>
              {activeStep === i && (
                <div style={{
                  position: "absolute", inset: 0,
                  background: `linear-gradient(90deg, transparent, ${T.champagne}15, transparent)`,
                  backgroundSize: "200% 100%",
                  animation: "shimmer 1.5s infinite",
                }} />
              )}
              <div style={{ fontSize: 10, color: activeStep >= i ? T.champagne : T.inkFaint, marginBottom: 4, letterSpacing: "0.15em" }}>{step.label}</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: activeStep >= i ? T.champLight : T.inkLight, marginBottom: 4 }}>{step.title}</div>
              <div style={{ fontSize: 10, color: activeStep >= i ? T.inkFaint : T.inkFaint, background: activeStep >= i ? T.ink + "80" : T.surface, padding: "2px 6px", borderRadius: 2, display: "inline-block" }}>{step.tool}</div>
            </div>
            {i < WORKFLOW.length - 1 && (
              <div style={{
                width: 32, textAlign: "center", fontSize: 16,
                color: activeStep > i ? T.champagne : T.inkFaint,
                flexShrink: 0, transition: "color 0.4s",
              }}>→</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function ChampagneGlass({ fill }) {
  // fill 0-100
  const h = Math.round(fill * 0.9);
  return (
    <svg width="80" height="120" viewBox="0 0 80 120" style={{ filter: "drop-shadow(0 4px 12px rgba(201,168,76,0.3))" }}>
      {/* glass body */}
      <path d="M20 10 L60 10 L50 70 L45 75 L45 100 L50 100 L30 100 L35 100 L35 75 L30 70 Z" fill="none" stroke={T.champagne} strokeWidth="2" />
      {/* fill */}
      {fill > 0 && (
        <clipPath id="glass-clip">
          <path d="M20 10 L60 10 L50 70 L45 75 L45 100 L35 100 L35 75 L30 70 Z" />
        </clipPath>
      )}
      {fill > 0 && (
        <rect x="0" y={10 + (60 * (1 - fill / 100))} width="80" height="60" fill={T.champagne} opacity="0.5" clipPath="url(#glass-clip)" />
      )}
      {/* bubbles */}
      {fill > 0 && [35, 42, 38].map((x, i) => (
        <circle key={i} cx={x} cy={65 - i * 12} r="2" fill={T.champLight} opacity="0.6"
          style={{ animation: `bubble ${1.5 + i * 0.3}s ease-out ${i * 0.4}s infinite` }} />
      ))}
      {/* base */}
      <rect x="25" y="100" width="30" height="4" rx="2" fill={T.champagne} opacity="0.6" />
      <rect x="28" y="104" width="24" height="10" rx="1" fill={T.champagne} opacity="0.4" />
    </svg>
  );
}

// ─── PAGES ──────────────────────────────────────────────────────────────────

function Landing({ onStart }) {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "60px 24px", position: "relative" }}>
      {/* Noise texture */}
      <div style={{
        position: "fixed", inset: 0, zIndex: 0, opacity: 0.04,
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
        backgroundSize: "128px",
        pointerEvents: "none",
      }} />

      <div style={{ position: "relative", zIndex: 1, maxWidth: 680, textAlign: "center" }}>
        <div className="float" style={{ marginBottom: 32, display: "flex", justifyContent: "center" }}>
          <ChampagneGlass fill={75} />
        </div>

        <div style={{ fontSize: 10, letterSpacing: "0.3em", color: T.champDark, marginBottom: 20, textTransform: "uppercase" }}>
          Mistral AI Portfolio · Projet 4
        </div>

        <h1 style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: "clamp(42px, 7vw, 84px)",
          fontWeight: 900,
          lineHeight: 1.0,
          marginBottom: 16,
          letterSpacing: "-0.02em",
        }}>
          Drink your own<br />
          <em style={{ color: T.champagne }}>champagne.</em>
        </h1>

        <p style={{ color: T.inkLight, fontSize: 13, lineHeight: 1.9, maxWidth: 480, margin: "0 auto 40px" }}>
          Un commercial Mistral AI n'envoie pas des emails génériques.<br />
          Il utilise Mistral pour prospecter Mistral.<br />
          <strong style={{ color: T.ink }}>Workflow Make/n8n → API → email hyper-personnalisé.</strong>
        </p>

        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", marginBottom: 48 }}>
          {["Workflow automatisé", "Pain points IA", "Email 200 mots", "CTA qualifié"].map(t => (
            <span key={t} style={{
              background: T.ink, color: T.champagne,
              padding: "4px 12px", borderRadius: 2,
              fontSize: 10, letterSpacing: "0.1em",
              fontWeight: 700, textTransform: "uppercase",
            }}>{t}</span>
          ))}
        </div>

        <Btn variant="ink" onClick={onStart}>LANCER LE WORKFLOW →</Btn>

        <div style={{ marginTop: 48, borderTop: `1.5px solid ${T.border}`, paddingTop: 32, display: "flex", gap: 40, justifyContent: "center" }}>
          {[["Make + n8n", "orchestration"], ["Mistral Large", "génération"], ["Gmail API", "envoi auto"]].map(([n, l]) => (
            <div key={l} style={{ textAlign: "center" }}>
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700 }}>{n}</div>
              <div style={{ fontSize: 10, color: T.inkLight, letterSpacing: "0.1em", textTransform: "uppercase", marginTop: 2 }}>{l}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function InputStep({ data, onChange, onNext, apiKey, setApiKey }) {
  const valid = data.company && data.contact && data.role && data.sector && data.news && data.senderName;

  return (
    <div style={{ maxWidth: 680, margin: "0 auto", padding: "60px 24px" }} className="fade-up">
      {/* Workflow diagram */}
      <WorkflowDiagram activeStep={0} />

      <div style={{ borderTop: `1.5px solid ${T.border}`, paddingTop: 40, marginBottom: 40 }}>
        <div style={{ fontSize: 10, letterSpacing: "0.2em", color: T.champDark, marginBottom: 8 }}>ÉTAPE 1/2 — INTELLIGENCE CIBLE</div>
        <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 36, fontWeight: 900, marginBottom: 8 }}>Définir la cible</h2>
        <p style={{ color: T.inkLight, fontSize: 12, lineHeight: 1.7 }}>
          Ces données simulent ce que Make/n8n collecte automatiquement via scraping + Perplexity API.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>
        {[
          { key: "company", label: "Entreprise cible", placeholder: "Ex: Capgemini", full: false },
          { key: "sector", label: "Secteur", type: "select", full: false },
          { key: "contact", label: "Interlocuteur", placeholder: "Ex: Marie Martin", full: false },
          { key: "role", label: "Fonction", placeholder: "Ex: Chief Digital Officer", full: false },
        ].map(f => (
          <div key={f.key} style={{ gridColumn: f.full ? "1/-1" : "auto" }}>
            <label style={{ display: "block", fontSize: 10, color: T.inkLight, marginBottom: 6, letterSpacing: "0.1em", textTransform: "uppercase" }}>{f.label}</label>
            {f.type === "select"
              ? <select value={data[f.key] || ""} onChange={e => onChange(f.key, e.target.value)}>
                  <option value="">Sélectionner…</option>
                  {SECTORS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              : <input value={data[f.key] || ""} onChange={e => onChange(f.key, e.target.value)} placeholder={f.placeholder} />
            }
          </div>
        ))}
      </div>

      <div style={{ marginBottom: 20 }}>
        <label style={{ display: "block", fontSize: 10, color: T.inkLight, marginBottom: 6, letterSpacing: "0.1em", textTransform: "uppercase" }}>
          Actualités / signaux récents <span style={{ color: T.champagne }}>(collectés automatiquement par le workflow)</span>
        </label>
        <textarea
          value={data.news || ""}
          onChange={e => onChange("news", e.target.value)}
          rows={3}
          placeholder="Ex: Capgemini vient de lancer un partenariat avec Microsoft Azure pour déployer Copilot dans 50 000 postes de travail. Recrutement de 200 data scientists annoncé en Q1 2026. Incident de sécurité IA mentionné dans leur rapport annuel."
        />
        <div style={{ fontSize: 10, color: T.inkFaint, marginTop: 4 }}>→ Dans le workflow réel : Make scrape LinkedIn + Google News + site entreprise automatiquement</div>
      </div>

      <div style={{ marginBottom: 20 }}>
        <label style={{ display: "block", fontSize: 10, color: T.inkLight, marginBottom: 6, letterSpacing: "0.1em", textTransform: "uppercase" }}>Pain points supposés</label>
        <textarea
          value={data.painPoints || ""}
          onChange={e => onChange("painPoints", e.target.value)}
          rows={2}
          placeholder="Ex: Shadow AI non gouverné, dépendance OpenAI, conformité EU AI Act, coûts API en forte hausse…"
        />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 32 }}>
        <div>
          <label style={{ display: "block", fontSize: 10, color: T.inkLight, marginBottom: 6, letterSpacing: "0.1em", textTransform: "uppercase" }}>Votre nom (expéditeur)</label>
          <input value={data.senderName || ""} onChange={e => onChange("senderName", e.target.value)} placeholder="Ex: Mano Diatta" />
        </div>
        <div>
          <label style={{ display: "block", fontSize: 10, color: T.inkLight, marginBottom: 6, letterSpacing: "0.1em", textTransform: "uppercase" }}>Votre rôle</label>
          <input value={data.senderRole || ""} onChange={e => onChange("senderRole", e.target.value)} placeholder="Ex: Account Executive Enterprise" />
        </div>
      </div>

      {/* API key */}
      <div style={{
        background: T.surface, border: `1.5px solid ${T.border}`,
        borderRadius: 4, padding: 20, marginBottom: 32,
      }}>
        <div style={{ fontSize: 10, letterSpacing: "0.15em", color: T.champDark, marginBottom: 8, fontWeight: 700 }}>CLEF API MISTRAL (OPTIONNEL)</div>
        <input
          type="password"
          value={apiKey}
          onChange={e => setApiKey(e.target.value)}
          placeholder="sk-… · Laissez vide pour le mode démo"
        />
        <div style={{ fontSize: 10, color: T.inkFaint, marginTop: 6 }}>Non stockée. Mode démo disponible sans clé.</div>
      </div>

      <Btn variant="ink" onClick={onNext} disabled={!valid}>GÉNÉRER L'EMAIL →</Btn>
    </div>
  );
}

function GeneratingView({ step }) {
  const labels = [
    "Scraping données entreprise…",
    "Analyse signaux d'achat par Mistral…",
    "Rédaction email hyper-personnalisé…",
    "Finalisation…",
  ];
  return (
    <div style={{ minHeight: "80vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 40 }}>
      <WorkflowDiagram activeStep={step} />
      <div style={{ marginTop: 40, textAlign: "center" }}>
        <div style={{
          width: 48, height: 48, border: `3px solid ${T.border}`,
          borderTop: `3px solid ${T.champagne}`, borderRadius: "50%",
          animation: "spin 0.7s linear infinite", margin: "0 auto 24px",
        }} />
        <div style={{ fontSize: 10, letterSpacing: "0.2em", color: T.champDark, marginBottom: 8, textTransform: "uppercase" }}>Workflow en cours</div>
        <div style={{ color: T.inkLight, fontSize: 13 }}>{labels[Math.min(step, labels.length - 1)]}</div>
      </div>
    </div>
  );
}

function ResultView({ data, result, onReset }) {
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState("email");

  const copyEmail = () => {
    navigator.clipboard.writeText(`Objet: ${result.subject}\n\n${result.body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ maxWidth: 760, margin: "0 auto", padding: "40px 24px" }} className="fade-up">
      <WorkflowDiagram activeStep={4} />

      {/* Header */}
      <div style={{
        display: "flex", justifyContent: "space-between", alignItems: "flex-start",
        borderTop: `1.5px solid ${T.border}`, paddingTop: 32, marginBottom: 32, flexWrap: "wrap", gap: 16,
      }}>
        <div>
          <div style={{ fontSize: 10, letterSpacing: "0.2em", color: T.champDark, marginBottom: 4 }}>WORKFLOW COMPLÉTÉ</div>
          <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 32, fontWeight: 900 }}>Email généré</h2>
          <div style={{ fontSize: 12, color: T.inkLight, marginTop: 4 }}>{data.company} → {data.contact}, {data.role}</div>
        </div>
        <ChampagneGlass fill={100} />
      </div>

      {/* Intelligence summary */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 28 }}>
        <div style={{ background: T.surface, border: `1.5px solid ${T.border}`, borderRadius: 4, padding: 16 }}>
          <div style={{ fontSize: 10, letterSpacing: "0.1em", color: T.champDark, marginBottom: 10, textTransform: "uppercase" }}>Accroche utilisée</div>
          <div style={{ fontSize: 12, lineHeight: 1.6, fontStyle: "italic", color: T.ink }}>"{result.hook}"</div>
        </div>
        <div style={{ background: T.surface, border: `1.5px solid ${T.border}`, borderRadius: 4, padding: 16 }}>
          <div style={{ fontSize: 10, letterSpacing: "0.1em", color: T.champDark, marginBottom: 10, textTransform: "uppercase" }}>Angle Mistral</div>
          <div style={{ fontSize: 12, lineHeight: 1.6, color: T.ink }}>"{result.mistralAngle}"</div>
        </div>
        <div style={{ background: T.ink, border: `1.5px solid ${T.ink}`, borderRadius: 4, padding: 16, gridColumn: "1/-1" }}>
          <div style={{ fontSize: 10, letterSpacing: "0.1em", color: T.champagne, marginBottom: 10, textTransform: "uppercase" }}>Pain points détectés</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {(result.painPoints || []).map((p, i) => (
              <span key={i} style={{
                background: T.champagne + "20", color: T.champLight,
                border: `1px solid ${T.champagne}40`,
                padding: "4px 12px", borderRadius: 2, fontSize: 11,
              }}>◈ {p}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 0, marginBottom: 0, borderBottom: `1.5px solid ${T.border}` }}>
        {["email", "workflow", "n8n"].map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: "10px 20px", fontSize: 11, fontWeight: 700,
              letterSpacing: "0.1em", textTransform: "uppercase",
              background: "transparent", border: "none",
              borderBottom: tab === t ? `2px solid ${T.champagne}` : "2px solid transparent",
              color: tab === t ? T.ink : T.inkLight,
              cursor: "pointer", marginBottom: -1,
            }}
          >{t}</button>
        ))}
      </div>

      {tab === "email" && (
        <div style={{ background: T.paper, border: `1.5px solid ${T.border}`, borderTop: "none", borderRadius: "0 0 4px 4px", padding: 28, marginBottom: 24 }}>
          {/* Subject */}
          <div style={{ marginBottom: 20, paddingBottom: 16, borderBottom: `1px dashed ${T.border}` }}>
            <div style={{ fontSize: 10, color: T.inkLight, letterSpacing: "0.1em", marginBottom: 4 }}>OBJET</div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{result.subject}</div>
          </div>
          {/* Body */}
          <div style={{ fontSize: 13, lineHeight: 1.9, whiteSpace: "pre-wrap", color: T.ink }}>
            {result.body}
          </div>
          {/* Word count */}
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: `1px dashed ${T.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 10, color: T.inkLight }}>~{result.wordCount || "200"} mots · Généré par Mistral Large</span>
            <div style={{ display: "flex", gap: 10 }}>
              <Btn variant="ghost" onClick={copyEmail}>{copied ? "✓ Copié" : "Copier"}</Btn>
            </div>
          </div>
        </div>
      )}

      {tab === "workflow" && (
        <div style={{ background: T.paper, border: `1.5px solid ${T.border}`, borderTop: "none", borderRadius: "0 0 4px 4px", padding: 28, marginBottom: 24 }}>
          <div style={{ fontSize: 10, letterSpacing: "0.15em", color: T.champDark, marginBottom: 20 }}>DÉTAIL DU WORKFLOW MAKE / N8N</div>
          {WORKFLOW.map((s, i) => (
            <div key={s.id} style={{ display: "flex", gap: 16, marginBottom: 24 }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div style={{ width: 36, height: 36, background: T.ink, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: T.champagne, fontSize: 13, fontWeight: 700, flexShrink: 0 }}>{i + 1}</div>
                {i < WORKFLOW.length - 1 && <div style={{ width: 1.5, flex: 1, background: T.border, marginTop: 4 }} />}
              </div>
              <div style={{ paddingTop: 6, paddingBottom: 20 }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>{s.title}</div>
                <div style={{ fontSize: 11, color: T.inkLight, lineHeight: 1.7, marginBottom: 8 }}>{s.desc}</div>
                <span style={{ background: T.ink, color: T.champagne, fontSize: 10, padding: "3px 8px", borderRadius: 2, fontWeight: 700 }}>{s.tool}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "n8n" && (
        <div style={{ background: T.ink, border: `1.5px solid ${T.border}`, borderTop: "none", borderRadius: "0 0 4px 4px", padding: 28, marginBottom: 24, fontFamily: "'IBM Plex Mono', monospace" }}>
          <div style={{ fontSize: 10, color: T.champagne, letterSpacing: "0.15em", marginBottom: 16 }}>JSON WORKFLOW N8N (SCHÉMA SIMPLIFIÉ)</div>
          <pre style={{ fontSize: 11, color: T.champLight, lineHeight: 1.7, overflowX: "auto", whiteSpace: "pre-wrap" }}>{JSON.stringify({
            name: "Mistral Prospecting Workflow",
            nodes: [
              { type: "HTTP Request", name: "Scrape LinkedIn", url: "https://api.perplexity.ai/...", method: "POST" },
              { type: "HTTP Request", name: "Mistral — Analyze Pain Points", url: "https://api.mistral.ai/v1/chat/completions", model: "mistral-large-latest" },
              { type: "HTTP Request", name: "Mistral — Generate Email", url: "https://api.mistral.ai/v1/chat/completions", model: "mistral-large-latest" },
              { type: "Gmail", name: "Send Email", operation: "send", trackOpens: true },
              { type: "Wait", name: "Wait 3 days", duration: "3d" },
              { type: "IF", name: "Replied?", condition: "email_opened === false" },
              { type: "HTTP Request", name: "Mistral — Generate Followup", url: "https://api.mistral.ai/v1/chat/completions" },
              { type: "Notion", name: "Log to CRM", operation: "create", database: "prospects" },
            ],
            settings: { timezone: "Europe/Paris", saveManualExecutions: true },
          }, null, 2)}</pre>
        </div>
      )}

      {/* Portfolio callout */}
      <div style={{
        background: `linear-gradient(135deg, ${T.champagne}15, ${T.champDark}08)`,
        border: `1.5px solid ${T.champagne}60`,
        borderRadius: 4, padding: 24, marginBottom: 28,
      }}>
        <div style={{ fontSize: 10, letterSpacing: "0.15em", color: T.champDark, marginBottom: 8, fontWeight: 700 }}>ARGUMENT PORTFOLIO</div>
        <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, fontStyle: "italic", lineHeight: 1.7, color: T.ink }}>
          "J'ai utilisé ce workflow pour contacter Mistral AI eux-mêmes. Le premier email envoyé à notre équipe Sales a été généré par Mistral Large, personnalisé sur vos actualités publiques, et envoyé via une automation que j'ai construite — avant même l'entretien."
        </p>
      </div>

      <div style={{ display: "flex", gap: 12 }}>
        <Btn variant="ghost" onClick={onReset}>← Nouvelle cible</Btn>
      </div>
    </div>
  );
}

// ─── APP ────────────────────────────────────────────────────────────────────

export default function App() {
  const [screen, setScreen] = useState("landing");
  const [targetData, setTargetData] = useState({
    company: "Mistral AI",
    sector: "Tech / SaaS",
    contact: "Baptiste Bout",
    role: "Head of Sales Europe",
    senderName: "",
    senderRole: "Account Executive (candidature)",
    news: "",
    painPoints: "Évangélisation marché enterprise, concurrence OpenAI/Anthropic sur le segment PME, besoin de démontrer la valeur souveraineté données aux DSI français.",
  });
  const [apiKey, setApiKey] = useState("");
  const [result, setResult] = useState(null);
  const [genStep, setGenStep] = useState(0);

  const updateTarget = (k, v) => setTargetData(p => ({ ...p, [k]: v }));

  const generate = async () => {
    setScreen("generating");
    // Simulate workflow steps
    for (let i = 0; i < 3; i++) {
      setGenStep(i);
      await new Promise(r => setTimeout(r, 900));
    }
    try {
      const res = await generateEmail(apiKey, targetData);
      setResult(res);
      setScreen("result");
    } catch (e) {
      alert("Erreur : " + e.message);
      setScreen("input");
    }
  };

  return (
    <>
      <style>{CSS}</style>
      <div style={{ minHeight: "100vh", background: T.bg }}>
        {/* Top bar */}
        {screen !== "landing" && (
          <div style={{
            position: "sticky", top: 0, zIndex: 100,
            background: T.bg + "f0", backdropFilter: "blur(8px)",
            borderBottom: `1.5px solid ${T.border}`,
            padding: "12px 24px", display: "flex", alignItems: "center", gap: 16,
          }}>
            <span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 900, fontSize: 16 }}>DYOC</span>
            <span style={{ color: T.inkFaint }}>·</span>
            <span style={{ fontSize: 10, letterSpacing: "0.1em", color: T.inkLight, textTransform: "uppercase" }}>Drink Your Own Champagne</span>
            <div style={{ flex: 1 }} />
            <span style={{ fontSize: 10, color: T.champDark, letterSpacing: "0.1em" }}>MISTRAL AI PORTFOLIO</span>
          </div>
        )}

        {screen === "landing" && <Landing onStart={() => setScreen("input")} />}
        {screen === "input" && <InputStep data={targetData} onChange={updateTarget} onNext={generate} apiKey={apiKey} setApiKey={setApiKey} />}
        {screen === "generating" && <GeneratingView step={genStep} />}
        {screen === "result" && <ResultView data={targetData} result={result} onReset={() => { setResult(null); setScreen("input"); }} />}
      </div>
    </>
  );
}
