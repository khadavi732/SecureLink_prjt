const app = document.querySelector("#app");
const toast = document.querySelector("#toast");

const STORAGE = {
  history: "securelink-history",
  account: "securelink-account",
  profile: "securelink-profile",
  session: "securelink-session"
};

const defaults = {
  history: [
    {
      id: 14,
      title: "ECDH Lab Run #14",
      type: "Handshake",
      date: "2026-12-09",
      status: "Secure",
      notes: "Baseline TLS 1.3 handshake verified during CS-402 lab session.",
      duration: "4.2s"
    },
    {
      id: 13,
      title: "Mallory Key Swap Test",
      type: "MITM",
      date: "2026-12-08",
      status: "Attack Detected",
      notes: "Mallory attempted to replace the ephemeral public key.",
      duration: "3.8s"
    },
    {
      id: 12,
      title: "TLS 1.3 Baseline",
      type: "Handshake",
      date: "2026-12-07",
      status: "Secure",
      notes: "Authenticated ECDH exchange completed successfully.",
      duration: "3.5s"
    }
  ],
  profile: {
    name: "Alex Rivera",
    email: "alex.rivera@university.edu",
    studentId: "CS402-2026",
    role: "Student"
  }
};

function load(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (error) {
    console.warn(`Unable to read ${key}`, error);
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Unable to save ${key}`, error);
    notify("The browser could not save local data.");
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function normalizeProfile(profile) {
  return {
    name: profile?.name?.trim() || "Alex Rivera",
    email: profile?.email?.trim() || "alex.rivera@university.edu",
    studentId: profile?.studentId?.trim() || "CS402-2026",
    role: profile?.role?.trim() || "Student"
  };
}

const state = {
  page: "splash",
  history: load(STORAGE.history, defaults.history),
  account: load(STORAGE.account, null),
  profile: normalizeProfile(load(STORAGE.profile, defaults.profile)),
  selectedId: null,
  selectedResult: null,
  query: "",
  type: "all",
  status: "all",
  sort: "newest",
  handshake: 0,
  handshakeExecution: {
    isRunning: false,
    isPaused: false,
    currentStage: 1
  },
  mitm: 0,
  mitmMode: "vulnerable",
  message: "Meet me at 10:00",
  modifiedMessage: "Meet me at 10:00 — modified",
  sendingMessage: false,
  crack: {
    status: "idle",
    attempts: 0,
    running: false,
    plaintext: ""
  },
  payload: { handshake: null, mitm: null },
  timer: null,
  splashTimer: null,
  labStartedAt: null
};

const titles = {
  dashboard: ["Welcome to SecureLink", "Explore secure communication and cybersecurity."],
  handshake: ["Handshake Lab", "Explore how Alice and Bob establish a secure channel."],
  mitm: ["MITM Lab", "Understand how an attacker attempts to intercept communication."],
  history: ["Simulation History", "View and manage previous cybersecurity simulations."],
  detail: ["Simulation Detail", "Review and edit the selected record."],
  result: ["Simulation Results", "Review the outcome and event timeline."],
  profile: ["Profile", "Manage your SecureLink account."]
};

function brand() {
  return `<div class="brand brand-logo">${logoSvg("brand-logo-svg")}</div>`;
}

function logoSvg(className = "") {
  return `<svg class="${className}" viewBox="0 0 256 256" role="img" aria-label="SecureLink application icon">
    <rect width="256" height="256" rx="28" fill="#081421"/>
    <path class="terminal-frame" d="M6 44V6h38M212 6h38v38M250 212v38h-38M44 250H6v-38" fill="none" stroke="#1d5e78" stroke-width="4"/>
    <path class="terminal-screen" d="M70 72h108a6 6 0 0 1 6 6v66a6 6 0 0 1-6 6H70a6 6 0 0 1-6-6V78a6 6 0 0 1 6-6Z" fill="none" stroke="#49f1ef" stroke-width="6"/>
    <path d="M94 162h60l14 14H80l14-14Z" fill="#49f1ef"/>
    <g class="magnifier">
      <circle cx="154" cy="145" r="26" fill="#081421" stroke="#49f1ef" stroke-width="6"/>
      <path d="M174 165l18 18" fill="none" stroke="#49f1ef" stroke-width="7" stroke-linecap="round"/>
      <path d="M141 145l8 7 14-14" fill="none" stroke="#49f1ef" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
  </svg>`;
}

function splashView() {
  return `<main class="splash boot-splash">
    <section class="boot-card" aria-label="SecureLink startup animation">
      <div class="boot-logo">${logoSvg("boot-logo-svg")}</div>
      <div class="boot-title">SecureLink</div>
      <div class="boot-subtitle">Secure Connections. Smarter Learning.</div>
      <div class="boot-progress"><span></span></div>
      <div class="boot-status"><span class="boot-dot"></span><span id="bootStatus">Initializing secure workspace...</span></div>
      <button class="boot-skip" type="button" data-action="skip-splash">Skip intro</button>
    </section>
  </main>`;
}

function shell(content, active) {
  const nav = [
    ["dashboard", "▦ Dashboard"],
    ["handshake", "⇄ Handshake Lab"],
    ["mitm", "◈ MITM Lab"],
    ["history", "◷ Simulation History"],
    ["profile", "♙ Profile"]
  ];
  const profileName = state.profile.name || "Alex Rivera";
  const profileRole = state.profile.role?.trim() || "Student";
  const initials = profileName
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpper;

  return `<div class="app">
    <aside class="side" id="side">
      ${brand()}
      <nav class="nav">
        ${nav.map(([page, label]) => `<button class="${active === page ? "active" : ""}" data-page="${page}">${label}</button>`).join("")}
      </nav>
      <button class="logout" data-action="logout">↪ Logout</button>
    </aside>
    <div class="overlay" id="overlay"></div>
    <main class="main">
      <header class="topbar">
        <div class="topbar-left">
          <button class="menu" id="menu" aria-label="Open menu">☰</button>
          <div><h2>${titles[active][0]}</h2><p>${titles[active][1]}</p></div>
        </div>
        <div class="user">
          <div class="user-copy"><strong>${escapeHtml(profileName)}</strong><small>${escapeHtml(profileRole)}</small></div>
          <div class="avatar">${escapeHtml(initials)}</div>
        </div>
      </header>
      <div class="content">${content}</div>
    </main>
  </div>`;
}

function field(label, name, placeholder, type = "text", value = "") {
  const password = type === "password";
  return `<div class="field">
    <label for="${name}">${label}</label>
    <div class="password-wrap">
      <input class="input" id="${name}" name="${name}" type="${type}" placeholder="${placeholder}" value="${escapeHtml(value)}" required>
      ${password ? `<button type="button" class="toggle-password" data-target="${name}" aria-label="Show password">Show</button>` : ""}
    </div>
  </div>`;
}

function auth(type) {
  const signup = type === "signup";
  const reset = type === "reset";
  const demoHint = type === "signin"
    ? `<div class="demo-hint">Demo: <strong>demo@securelink.local</strong> / <strong>demo123</strong></div>`
    : "";

  return `<main class="auth">
    <section class="auth-left">
      ${brand()}
      <div class="hero">
        <span class="tag">◇ Interactive Security Labs</span>
        <h1>${signup ? "Start Learning<br>Applied Cryptography" : "Master Cryptographic<br>Handshakes & MITM Defense"}</h1>
        <p>${signup ? "Create an account to step through ECDH key exchanges and attack simulations." : "Explore how Alice and Bob establish encrypted channels and how Mallory's attacks are detected."}</p>
      </div>
    </section>
    <section class="auth-right">
      <form class="auth-card" id="authForm" data-type="${type}">
        <h1>${signup ? "Create Your Account" : reset ? "Reset Password" : "Welcome Back"}</h1>
        <p>${signup ? "Join SecureLink and explore interactive security labs." : reset ? "Enter your university email for a secure reset link." : "Sign in to continue your cybersecurity simulations."}</p>
        ${signup ? field("Full Name", "name", "Alex Rivera") : ""}
        ${field("Email Address", "email", "alex.rivera@university.edu", "email")}
        ${!reset ? field("Password", "password", "Minimum 8 characters", "password") : ""}
        ${signup ? field("Confirm Password", "confirm", "Repeat password", "password") : ""}
        ${type === "signin" ? `<div class="check"><label><input type="checkbox" name="remember" checked> Keep me signed in</label><button type="button" class="forgot" data-page="reset">Forgot password?</button></div>` : ""}
        ${demoHint}
        <div class="form-error" id="formError" role="alert"></div>
        <button class="btn primary" type="submit">${signup ? "Create Account" : reset ? "Send Reset Link" : "Sign In"}</button>
        <div class="switch">${reset ? `<button type="button" data-page="signin">← Back to Sign In</button>` : `${signup ? "Already have an account?" : "Don't have an account?"} <button type="button" data-page="${signup ? "signin" : "signup"}">${signup ? "Sign In" : "Create Account"}</button>`}</div>
      </form>
    </section>
  </main>`;
}

function stat(value, label, icon = "") {
  return `<article class="stat"><span>${label}</span><strong>${value}</strong>${icon ? `<small>${icon}</small>` : ""}</article>`;
}

function dashboard() {
  const handshakeCount = state.history.filter((item) => item.type === "Handshake").length;
  const mitmCount = state.history.filter((item) => item.type === "MITM").length;
  const secureCount = state.history.filter((item) => item.status === "Secure").length;

  return shell(`
    <div class="endpoint">GET /api/simulations — Authenticated <span class="right"><span class="pill live">Live Data</span></span></div>
    <section class="grid4">
      ${stat(state.history.length, "Total Simulations", "▦")}
      ${stat(handshakeCount, "Handshake Simulations", "⇄")}
      ${stat(mitmCount, "MITM Attempts", "◈")}
      ${stat(secureCount, "Secure Results", "◇")}
    </section>
    <section class="grid2" style="margin-top:18px">
      <article class="feature"><h3>⇄ Secure Handshake</h3><p>Explore how two parties establish a secure communication channel.</p><button class="btn primary" data-page="handshake">▶ Start Handshake</button></article>
      <article class="feature"><h3>◈ MITM Simulation</h3><p>Understand how an attacker attempts to intercept communication.</p><button class="btn primary" data-page="mitm">◇ Start MITM Simulation</button></article>
    </section>
    <section class="gridmain" style="margin-top:18px">
      <article class="card">
        <div class="card-heading"><h2>Recent Simulation History</h2><button class="link" data-page="history">View All</button></div>
        ${historyTable(state.history.slice(0, 3), true)}
      </article>
      <article class="card">
        <h2>ⓘ Learning Overview</h2>
        <p>SecureLink demonstrates authenticated ECDH key exchange and how Mallory attempts to intercept communication.</p>
        <div class="activity-list">
          ${state.history.slice(0, 3).map((item) => `<div><span class="${item.status === "Secure" ? "ok-text" : "bad-text"}">●</span> ${escapeHtml(item.title)}</div>`).join("")}
        </div>
      </article>
    </section>
  `, "dashboard");
}

function historyTable(rows, compact = false) {
  if (!rows.length) {
    return `<div class="empty-state"><strong>No simulations found</strong><span>Try changing the filters or create a new simulation.</span></div>`;
  }
  return `<div class="tablewrap"><table><thead><tr><th>Simulation Name</th><th>Type</th><th>Date</th><th>Status</th>${compact ? "<th>Action</th>" : "<th>Actions</th>"}</tr></thead><tbody>
    ${rows.map((item) => `<tr>
      <td>${escapeHtml(item.title)}</td><td>${item.type}</td><td>${item.date}</td>
      <td><span class="pill ${item.status === "Secure" ? "ok" : "bad"}">${item.status}</span></td>
      <td><div class="actions">
        <button class="link" data-detail="${item.id}">View</button>
        ${compact ? "" : `<button class="link" data-edit="${item.id}">Edit</button><button class="link danger-text" data-delete="${item.id}">Delete</button>`}
      </div></td>
    </tr>`).join("")}
  </tbody></table></div>`;
}

function party(letter, name, role, mallory = false) {
  return `<div class="party ${mallory ? "mallory" : ""}"><div class="party-icon">${letter}</div><strong>${name}</strong><span>${role}</span></div>`;
}

function eventDetails(type, stage) {
  const authenticated = state.mitmMode === "authenticated";
  if (type === "handshake") {
    return [
      "Curve: NIST P-256 (secp256r1). Alice initiates an ephemeral ECDH exchange.",
      "Authentication: Bob's certificate and signature are verified.",
      "Alice public key: A_pub_256 · Bob public key: B_pub_256.",
      "Session key summary: ECDH shared secret derived; AES-GCM key fingerprint 7F3A…C91D.",
      "Secure Channel Established. Ciphertext: AES-GCM(plaintext) with a fresh nonce."
    ];
  }
  if (authenticated) {
    return [
      "Curve: NIST P-256. Alice sends an authenticated ephemeral public key.",
      "Mallory attempts key substitution, but Bob verifies the signature/certificate.",
      "Authentication status: INVALID for Mallory's substituted key; session key mismatch.",
      "Mallory cannot derive Alice's session key. The intercepted channel is rejected.",
      "Attack detected. Secure channel remains authenticated; plaintext is not exposed."
    ];
  }
  return [
    "Curve: NIST P-256. Alice sends an unauthenticated ephemeral public key.",
    "Mallory substitutes M_pub for Alice's public key and creates a second exchange with Bob.",
    "Vulnerable ECDH: Alice derives key KA-M; Bob derives key KM-B.",
    "Mallory decrypts Alice's ciphertext, reads/modifies plaintext, then re-encrypts it.",
    "Attack succeeded. Bob receives Mallory's modified ciphertext without signature verification."
  ];
}

function bytesToHex(bytes) {
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex) {
  const normalized = hex.replaceAll(" ", "");
  if (!/^[0-9a-f]+$/i.test(normalized) || normalized.length % 2 !== 0) {
    throw new Error("Invalid ciphertext encoding.");
  }
  return Uint8Array.from(normalized.match(/.{2}/g).map((byte) => parseInt(byte, 16)));
}

async function encryptAndDecryptMessage(message) {
  const key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: nonce },
    key,
    new TextEncoder().encode(message)
  );
  const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce }, key, encrypted);

  return {
    plaintext: new TextDecoder().decode(decrypted),
    ciphertext: `nonce=${bytesToHex(nonce)}; data=${bytesToHex(encrypted)}`
  };
}

function crackAttemptPanel(crack = state.crack) {
  const status = crack.status === "success"
    ? `<span class="crack-status success">SUCCESS — ciphertext decrypted</span>`
    : crack.status === "failed"
      ? `<span class="crack-status failed">FAILED — no guessed key matched</span>`
      : crack.status === "error"
        ? `<span class="crack-status error">ERROR — crack attempt could not run</span>`
        : crack.running
          ? `<span class="crack-status running">TESTING RANDOM KEYS...</span>`
          : `<span class="crack-status idle">NOT RUN</span>`;
  const detail = crack.status === "success"
    ? `Recovered plaintext: ${escapeHtml(crack.plaintext)}`
    : crack.attempts > 0
      ? `${crack.attempts} random AES-256 key candidates tested.`
      : "Mallory can try to decrypt the captured ciphertext without the session key.";

  return `<div class="payload-block crack-block">
    <span>Mallory ciphertext crack attempt</span>
    ${status}
    <code>${detail}</code>
  </div>`;
}

function payloadPanel(type, payload = state.payload[type], mode = state.mitmMode, crack = state.crack) {
  if (!payload) {
    return `<div class="empty-payload">Send a message after the simulation reaches the final stage.</div>`;
  }
  if (type === "handshake") {
    return `<div class="payload-grid">
      <div class="payload-block"><span>Alice plaintext</span><code>${escapeHtml(payload.alicePlaintext)}</code></div>
      <div class="payload-block"><span>AES-256-GCM ciphertext (nonce + data)</span><code>${escapeHtml(payload.ciphertext)}</code></div>
      <div class="payload-block ok-block"><span>Bob decrypted plaintext</span><code>${escapeHtml(payload.bobPlaintext)}</code></div>
    </div>`;
  }
  if (mode === "authenticated") {
    return `<div class="payload-grid">
      <div class="payload-block"><span>Alice plaintext</span><code>${escapeHtml(payload.alicePlaintext)}</code></div>
      <div class="payload-block"><span>AES-256-GCM ciphertext (nonce + data)</span><code>${escapeHtml(payload.ciphertext)}</code></div>
      <div class="payload-block blocked-block"><span>Mallory Intercepted Payload</span><code>BLOCKED — signature verification failed</code></div>
      <div class="payload-block ok-block"><span>Bob received</span><code>No payload delivered; channel rejected</code></div>
      ${crackAttemptPanel(crack)}
    </div>`;
  }
  return `<div class="payload-grid">
    <div class="payload-block"><span>Alice plaintext</span><code>${escapeHtml(payload.alicePlaintext)}</code></div>
    <div class="payload-block"><span>Alice → Mallory ciphertext</span><code>${escapeHtml(payload.ciphertext)}</code></div>
    <div class="payload-block danger-block"><span>Mallory Intercepted Payload</span><code>${escapeHtml(payload.malloryPlaintext)}</code></div>
    <div class="payload-block warn-block"><span>Mallory → Bob ciphertext</span><code>${escapeHtml(payload.bobCiphertext)}</code></div>
    <div class="payload-block"><span>Bob decrypted plaintext</span><code>${escapeHtml(payload.bobPlaintext)}</code></div>
    ${crackAttemptPanel(crack)}
  </div>`;
}

function lab(type) {
  const mitm = type === "mitm";
  const stage = state[type];
  const authenticated = state.mitmMode === "authenticated";
  const labels = mitm
    ? authenticated
      ? ["Alice initiates authenticated ECDH.", "Mallory attempts key substitution.", "Bob verifies the signature/certificate.", "Mallory's key mismatch is rejected.", "Attack blocked; secure channel preserved."]
      : ["Alice initiates unauthenticated ECDH.", "Mallory substitutes her public key.", "Mallory establishes a second session with Bob.", "Mallory decrypts, modifies, and re-encrypts.", "Bob receives Mallory's modified payload."]
    : ["Connection initiation", "Authentication", "ECDH Key Exchange", "Key Derivation", "Secure Channel Established"];
  const progress = stage >= 4 ? 100 : ((stage + 1) / labels.length) * 100;
  const details = eventDetails(type, stage);
  const handshakeExecution = type === "handshake" ? state.handshakeExecution : null;
  const isHandshakeRunning = handshakeExecution?.isRunning === true;
  const isHandshakePaused = handshakeExecution?.isPaused === true;
  const handshakeCurrentStage = handshakeExecution?.currentStage || 1;
  const simulationStatus = isHandshakeRunning
    ? `<span class="pill simulation-status active"><span class="status-indicator"></span>Simulation Active</span>`
    : isHandshakePaused
      ? `<span class="pill simulation-status paused"><span class="status-indicator"></span>Paused</span>`
      : `<span class="pill simulation-status idle"><span class="status-indicator"></span>Idle</span>`;
  const modeControl = mitm
    ? `<div class="mode-control"><label for="mitmMode">MITM mode</label><select class="input" id="mitmMode"><option value="vulnerable">A — Unauthenticated / Vulnerable ECDH</option><option value="authenticated">B — Authenticated ECDH + Signature Verification</option></select></div>`
    : "";
  const messagePanel = stage >= 4
    ? `<section class="card message-panel">
        <h2>${mitm ? "Encrypted Message & MITM Payload" : "Send an Encrypted Message"}</h2>
        <p>${mitm ? "Use the final stage to test the selected MITM mode." : "Alice encrypts the message for Bob using the established session key."} AES-256-GCM runs in your browser with demo session keys.</p>
        <div class="message-row">
          <div class="field"><label for="messageInput">Alice message</label><input class="input" id="messageInput" value="${escapeHtml(state.message)}"></div>
          ${mitm && state.mitmMode === "vulnerable" ? `<div class="field"><label for="modifiedInput">Mallory modified message</label><input class="input" id="modifiedInput" value="${escapeHtml(state.modifiedMessage)}"></div>` : ""}
          <button class="btn ${mitm ? "danger" : "primary"}" data-action="${type}-send" ${state.sendingMessage ? "disabled" : ""}>${state.sendingMessage ? "Simulating..." : `Send ${mitm ? "Attack Payload" : "Encrypted Message"}`}</button>
        </div>
        ${mitm ? `<div class="attacker-crack">
          <div><strong>Crack attempt by Mallory</strong><span>Try random AES-256 keys against the captured ciphertext.</span></div>
          <button class="btn danger small" data-action="mitm-crack" ${state.crack.running || !state.payload.mitm ? "disabled" : ""}>${state.crack.running ? "Testing..." : "Try to Crack Ciphertext"}</button>
        </div>` : ""}
        ${payloadPanel(type)}
      </section>`
    : `<section class="card message-panel disabled-panel"><h2>Encrypted Message</h2><p>Complete the final stage to enable message encryption.</p></section>`;

  return shell(`
    <div class="endpoint">POST /api/simulate/${type} <span class="right">${type === "handshake" ? simulationStatus : ""}<span class="pill ${mitm ? "bad" : "ok"}">${mitm ? authenticated ? "Attack Blocked" : "MITM Succeeded" : "Secure Channel Established"}</span></span></div>
    <section class="lab-stage ${mitm ? "mitm-stage" : ""}">
      ${party("A", "Alice", "Client")}
      ${mitm ? party("M", "Mallory", "Attacker / MITM", true) : ""}
      <div class="channel"><div class="channel-label">${mitm ? authenticated ? "Authenticated ECDH + Signature" : "Unauthenticated / Vulnerable ECDH" : "ECDH P-256 · Authenticated"}</div><div class="channel-line ${isHandshakeRunning ? "signal-running" : ""}"></div><div class="channel-status">${mitm ? authenticated ? "Signature verification rejected Mallory" : "Key substitution succeeded" : "Secure channel established"}</div></div>
      ${party("B", "Bob", "Server")}
    </section>
    <div class="lab-progress"><span style="width:${progress}%"></span></div>
    ${modeControl}
    <div class="controls">
      ${type === "handshake"
        ? `<button class="btn primary" data-action="handshake-start" ${isHandshakeRunning ? "disabled" : ""}>${isHandshakeRunning ? '<span class="button-spinner"></span>Running...' : "▶ Start"}</button>
           ${isHandshakePaused
             ? `<button class="btn" data-action="handshake-resume">↻ Resume</button>`
             : `<button class="btn" data-action="handshake-pause" ${isHandshakeRunning ? "" : "disabled"}>Ⅱ Pause</button>`}`
        : `<button class="btn ${mitm ? "danger" : "primary"}" data-action="${type}-start">▶ Start</button>
           <button class="btn" data-action="${type}-pause">Ⅱ Pause</button>
           <button class="btn" data-action="${type}-resume">↻ Resume</button>`}
      <button class="btn" data-action="${type}-next">▶| Next Step</button>
      <button class="btn" data-action="${type}-reset">↻ Reset</button>
      <button class="btn primary save-lab" data-action="${type}-save">Save Result</button>
    </div>
    <section class="gridmain" style="margin-top:18px">
      <article class="card">
        <h2>${mitm ? "MITM Simulation Flow" : "Handshake Stages"}</h2>
        <div class="stage-list">${labels.map((label, index) => `<div class="stage ${index <= stage ? "active" : ""} ${type === "handshake" && index + 1 === handshakeCurrentStage ? "current-stage" : ""} ${type === "handshake" && isHandshakeRunning && index + 1 === handshakeCurrentStage ? "stage-running" : ""}">
          <span class="stage-num">${index + 1}</span><div><strong>${label}</strong><small>${index <= stage ? "Completed" : "Pending"}</small></div>
          <span class="pill ${index <= stage ? mitm ? "warn" : "ok" : ""}">${index <= stage ? mitm ? authenticated ? "Blocked" : "Succeeded" : "Completed" : "Pending"}</span>
        </div>`).join("")}</div>
      </article>
      <article class="card">
        <h2>Event Log</h2>
        <div class="events">${details.map((detail, index) => `<div class="event ${index > stage ? "muted-event" : ""}"><span>${String(index + 1).padStart(2, "0")}.</span>${detail}</div>`).join("")}</div>
        <button class="btn small" data-action="${type}-result" style="margin-top:16px">View Full Result</button>
      </article>
    </section>
    ${messagePanel}
  `, type);
}

function historyPage() {
  let rows = state.history.filter((item) =>
    item.title.toLowerCase().includes(state.query.toLowerCase()) &&
    (state.type === "all" || item.type === state.type) &&
    (state.status === "all" || item.status === state.status)
  );
  rows = [...rows].sort((a, b) => state.sort === "oldest" ? a.id - b.id : b.id - a.id);

  return shell(`
    <div class="head"><div><h1>Simulation History</h1><p>View, edit, export, and manage previous simulations.</p></div>
      <div class="toolbar"><button class="btn" data-action="export-json">Export JSON</button><button class="btn" data-action="export-csv">Export CSV</button><button class="btn primary" data-page="handshake">＋ New Simulation</button></div>
    </div>
    <section class="grid4">${stat(state.history.length, "Total Simulations")}${stat(state.history.filter((i) => i.type === "Handshake").length, "Handshake")}${stat(state.history.filter((i) => i.type === "MITM").length, "MITM")}</section>
    <div class="filters">
      <input class="input" id="search" value="${escapeHtml(state.query)}" placeholder="⌕ Search by title">
      <select class="input" id="type"><option value="all">All Types</option><option value="Handshake">Handshake</option><option value="MITM">MITM</option></select>
      <select class="input" id="status"><option value="all">All Statuses</option><option value="Secure">Secure</option><option value="Attack Detected">Attack Detected</option></select>
      <select class="input" id="sort"><option value="newest">Newest First</option><option value="oldest">Oldest First</option></select>
    </div>
    <article class="card history">${historyTable(rows)}</article>
    ${state.history.length ? `<div class="clear-area"><button class="link danger-text" data-action="clear-history">Clear all local history</button></div>` : ""}
  `, "history");
}

function detailPage(id) {
  const item = state.history.find((entry) => entry.id === Number(id));
  if (!item) {
    state.page = "history";
    return historyPage();
  }
  return shell(`
    <button class="link" data-page="history" style="margin-bottom:18px">← Back to History</button>
    <section class="detail">
      <article class="card">
        <div class="endpoint">GET /api/simulations/${item.id}<span class="right"><span class="pill ${item.status === "Secure" ? "ok" : "bad"}">${item.status}</span></span></div>
        <h2>${escapeHtml(item.title)}</h2><p>${item.type} · ${item.date} · ${item.duration}</p>
        <h3>Simulation Summary & Outcome</h3><p>${escapeHtml(item.notes)}</p>
        <h3>Event Log</h3><div class="events"><div class="event"><span>01.</span> Alice initiated a connection.</div><div class="event"><span>02.</span> Authentication completed.</div><div class="event"><span>03.</span> Secure channel established.</div></div>
      </article>
      <article class="card">
        <h2>Edit Simulation Record</h2><p>Update the title and notes for this local record.</p>
        <form id="editForm" data-id="${item.id}">
          <div class="field"><label>Simulation Title</label><input class="input" name="title" value="${escapeHtml(item.title)}" required></div>
          <div class="field"><label>Notes</label><textarea class="input" name="notes" rows="6" style="padding-top:12px">${escapeHtml(item.notes)}</textarea></div>
          <div class="detail-actions"><button type="button" class="btn" data-page="history">Cancel</button><button class="btn primary">Save Changes</button></div>
        </form>
      </article>
    </section>
  `, "detail");
}

function resultPage() {
  const result = state.selectedResult || {
    title: "ECDH Lab Run #14",
    type: "Handshake",
    date: "2026-12-09",
    status: "Secure",
    duration: "4.2s",
    notes: "Alice and Bob completed mutual verification and ephemeral ECDH key exchange without interference."
  };
  const mitm = result.type === "MITM";
  return shell(`
    <div class="endpoint">${escapeHtml(result.title)} · ${result.type} · ${result.date}<span class="right"><span class="pill ${mitm ? "bad" : "ok"}">${result.status}</span></span></div>
    <section class="gridmain">
      <article class="card"><h2>Communication Outcome</h2>
        <div class="result-flow">${party("A", "Alice", "Client")}<div class="channel-line"></div>${mitm ? party("M", "Mallory", "Attacker", true) : ""}${mitm ? `<div class="channel-line"></div>` : ""}${party("B", "Bob", "Server")}</div>
        <p>Status: ${mitm ? "Attack detected and communication aborted" : "Verified ECDH channel established"}</p>
      </article>
      <article class="card"><h2>Educational Analysis</h2><p>${escapeHtml(result.notes)}</p><div class="result-meta"><span>Duration</span><strong>${result.duration}</strong><span>Status</span><strong>${result.status}</strong></div></article>
    </section>
      <article class="card" style="margin-top:18px"><h2>${mitm ? "Mallory Intercepted Payload" : "Encrypted Message Payload"}</h2>${payloadPanel(result.type.toLowerCase(), result.payload, result.mitmMode, result.crack)}</article>
    <article class="card" style="margin-top:18px"><h2>Event Log Timeline</h2>
      <div class="tablewrap"><table><thead><tr><th>#</th><th>Event</th><th>Timestamp</th><th>Status</th></tr></thead><tbody>
        ${["Connection Initiation", "Authentication", "Key Exchange"].map((event, index) => `<tr><td>${String(index + 1).padStart(2, "0")}</td><td>${event}</td><td>10:00:${String(index * 2 + 1).padStart(2, "0")}</td><td><span class="pill ok">Successful</span></td></tr>`).join("")}
      </tbody></table></div>
      <div class="detail-actions"><button class="btn" data-page="${mitm ? "mitm" : "handshake"}">Back to Lab</button><button class="btn" data-page="history">View History</button><button class="btn primary" data-action="save-current-result">Save to History</button></div>
    </article>
  `, "result");
}

function profilePage() {
  const profile = state.profile;
  return shell(`
    <div class="head"><div><h1>Profile</h1><p>Manage your SecureLink account information.</p></div></div>
    <article class="card profile">
      <div class="profile-avatar">${escapeHtml(profile.name.slice(0, 2).toUpper())}</div>
      <form id="profileForm">
        <div class="profile-grid">
          ${field("Full Name", "name", "Alex Rivera", "text", profile.name)}
          ${field("Email", "email", "alex.rivera@university.edu", "email", profile.email)}
          ${field("Student ID", "studentId", "CS402-2026", "text", profile.studentId)}
          ${field("Role", "role", "Student", "text", profile.role)}
        </div>
        <div class="detail-actions"><button class="btn primary">Save Profile</button></div>
      </form>
    </article>
    <article class="card" style="margin-top:18px"><h2>Account Security</h2><p>Use a strong password and sign out on shared devices.</p><button class="btn" data-page="reset">Change Password</button></article>
  `, "profile");
}

function render() {
  clearTimeout(state.splashTimer);
  if (state.page === "splash") {
    app.innerHTML = splashView();
  } else if (["signin", "signup", "reset"].includes(state.page)) {
    app.innerHTML = auth(state.page);
  } else {
    const views = {
      dashboard,
      handshake: () => lab("handshake"),
      mitm: () => lab("mitm"),
      history: historyPage,
      detail: () => detailPage(state.selectedId),
      result: resultPage,
      profile: profilePage
    };
    app.innerHTML = views[state.page]();
  }
  bind();
  if (state.page === "splash") startSplash();
}

function startSplash() {
  const status = document.querySelector("#bootStatus");
  const messages = [
    "Initializing secure workspace...",
    "Loading cryptography modules...",
    "Verifying local session...",
    "SecureLink is ready."
  ];
  messages.forEach((message, index) => {
    setTimeout(() => {
      if (status) status.textContent = message;
    }, index * 850);
  });
  state.splashTimer = setTimeout(finishSplash, 3400);
}

function finishSplash() {
  clearTimeout(state.splashTimer);
  navigate(load(STORAGE.session, null) ? "dashboard" : "signin");
}

function bind() {
  document.querySelectorAll("[data-page]").forEach((element) => element.onclick = () => navigate(element.dataset.page));
  document.querySelectorAll("[data-detail]").forEach((element) => element.onclick = () => {
    state.selectedId = Number(element.dataset.detail);
    navigate("detail");
  });
  document.querySelectorAll("[data-edit]").forEach((element) => element.onclick = () => {
    state.selectedId = Number(element.dataset.edit);
    navigate("detail");
  });
  document.querySelectorAll("[data-delete]").forEach((element) => element.onclick = () => deleteHistory(Number(element.dataset.delete)));
  document.querySelectorAll("[data-action]").forEach((element) => element.onclick = () => action(element.dataset.action));
  document.querySelectorAll(".toggle-password").forEach((element) => element.onclick = () => {
    const input = document.querySelector(`#${element.dataset.target}`);
    input.type = input.type === "password" ? "text" : "password";
    element.textContent = input.type === "password" ? "Show" : "Hide";
  });

  const authForm = document.querySelector("#authForm");
  if (authForm) authForm.onsubmit = handleAuth;
  const editForm = document.querySelector("#editForm");
  if (editForm) editForm.onsubmit = handleEdit;
  const profileForm = document.querySelector("#profileForm");
  if (profileForm) profileForm.onsubmit = handleProfile;

  const search = document.querySelector("#search");
  if (search) search.oninput = () => {
    state.query = search.value;
    render();
    const newSearch = document.querySelector("#search");
    newSearch.focus();
    newSearch.selectionStart = newSearch.selectionEnd = newSearch.value.length;
  };
  ["type", "status", "sort"].forEach((name) => {
    const select = document.querySelector(`#${name}`);
    if (select) {
      select.value = state[name];
      select.onchange = () => {
        state[name] = select.value;
        render();
      };
    }
  });

  const mitmMode = document.querySelector("#mitmMode");
  if (mitmMode) {
    mitmMode.value = state.mitmMode;
    mitmMode.onchange = () => {
      state.mitmMode = mitmMode.value;
      state.payload.mitm = null;
      state.crack = { status: "idle", attempts: 0, running: false, plaintext: "" };
      render();
    };
  }
  const messageInput = document.querySelector("#messageInput");
  if (messageInput) messageInput.oninput = () => state.message = messageInput.value;
  const modifiedInput = document.querySelector("#modifiedInput");
  if (modifiedInput) modifiedInput.oninput = () => state.modifiedMessage = modifiedInput.value;

  const menu = document.querySelector("#menu");
  if (menu) menu.onclick = () => {
    document.querySelector("#side").classList.add("open");
    document.querySelector("#overlay").classList.add("show");
  };
  const overlay = document.querySelector("#overlay");
  if (overlay) overlay.onclick = closeMenu;
}

function navigate(page) {
  state.page = page;
  window.scrollTo(0, 0);
  render();
}

function closeMenu() {
  document.querySelector("#side")?.classList.remove("open");
  document.querySelector("#overlay")?.classList.remove("show");
}

async function handleAuth(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const type = form.dataset.type;
  const error = document.querySelector("#formError");
  const email = form.elements.email.value.trim().toLowerCase();
  const password = form.elements.password?.value || "";
  error.textContent = "";

  if (type === "reset") {
    if (!email) return error.textContent = "Email is required.";
    notify("A local password reset link has been created.");
    setTimeout(() => navigate("signin"), 500);
    return;
  }

  if (type === "signup") {
    const name = form.elements.name.value.trim();
    const confirm = form.elements.confirm.value;
    if (name.length < 2) return error.textContent = "Name must contain at least 2 characters.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return error.textContent = "Email format is invalid.";
    if (password.length < 8 || !/[A-Z]/.test(password) || !/\d/.test(password)) return error.textContent = "Password must contain 8 characters, an uppercase letter, and a number.";
    if (password !== confirm) return error.textContent = "Password and confirmation do not match.";
    state.account = { name, email, passwordHash: await hash(password) };
    state.profile = { name, email, studentId: "CS402-2026", role: "Student" };
    save(STORAGE.account, state.account);
    save(STORAGE.profile, state.profile);
    save(STORAGE.session, { email });
    notify("Account created successfully.");
    setTimeout(() => navigate("dashboard"), 450);
    return;
  }

  const demo = email === "demo@securelink.local" && password === "demo123";
  const validLocal = state.account && email === state.account.email && await hash(password) === state.account.passwordHash;
  if (!demo && !validLocal) {
    error.textContent = "Email or password is incorrect.";
    return;
  }
  save(STORAGE.session, { email });
  notify("Welcome back.");
  setTimeout(() => navigate("dashboard"), 450);
}

async function hash(value) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function handleEdit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const item = state.history.find((entry) => entry.id === Number(form.dataset.id));
  item.title = form.elements.title.value.trim();
  item.notes = form.elements.notes.value.trim();
  save(STORAGE.history, state.history);
  notify("Simulation record updated successfully.");
  setTimeout(() => navigate("history"), 350);
}

function handleProfile(event) {
  event.preventDefault();
  const form = event.currentTarget;
  state.profile = {
    name: form.elements.name.value.trim(),
    email: form.elements.email.value.trim(),
    studentId: form.elements.studentId.value.trim(),
    role: form.elements.role.value.trim()
  };
  save(STORAGE.profile, state.profile);
  notify("Profile updated successfully.");
  render();
}

function action(name) {
  if (name === "skip-splash") {
    finishSplash();
    return;
  }
  if (name === "logout") {
    localStorage.removeItem(STORAGE.session);
    notify("You have been logged out.");
    setTimeout(() => navigate("signin"), 400);
    return;
  }
  if (name === "clear-history") {
    if (!confirm("Clear all local simulation history?")) return;
    state.history = [];
    save(STORAGE.history, state.history);
    render();
    notify("Local history cleared successfully.");
    return;
  }
  if (name === "export-json") return download("securelink-history.json", JSON.stringify(state.history, null, 2), "application/json");
  if (name === "export-csv") return download("securelink-history.csv", csv(state.history), "text/csv");
  if (name === "save-current-result") return saveResult(state.selectedResult || makeResult("handshake"));
  if (name === "mitm-crack") {
    crackCiphertext();
    return;
  }

  const [type, command] = name.split("-");
  if (command === "send") {
    sendMessage(type);
    return;
  }
  if (command === "result") {
    if (state[type] < 4) {
      notify("Complete the final stage before viewing the result.");
      return;
    }
    state.selectedResult = makeResult(type);
    navigate("result");
    return;
  }
  if (command === "save") {
    if (state[type] < 4) {
      notify("Complete the final stage before saving the result.");
      return;
    }
    saveResult(makeResult(type));
    return;
  }
  runLab(type, command);
}

function runLab(type, command) {
  clearInterval(state.timer);
  if (command === "start") {
    state[type] = 0;
    if (type === "handshake") {
      state.handshakeExecution = { isRunning: true, isPaused: false, currentStage: 1 };
    }
    state.payload[type] = null;
    state.crack = { status: "idle", attempts: 0, running: false, plaintext: "" };
    state.labStartedAt = Date.now();
    state.timer = setInterval(() => {
      state[type] = Math.min(4, state[type] + 1);
      if (type === "handshake") {
        state.handshakeExecution.currentStage = state[type] + 1;
        if (state[type] === 4) {
          state.handshakeExecution.isRunning = false;
          state.handshakeExecution.isPaused = false;
          clearInterval(state.timer);
        }
      }
      render();
    }, 850);
  } else if (command === "resume") {
    if (type === "handshake") {
      state.handshakeExecution.isRunning = true;
      state.handshakeExecution.isPaused = false;
    }
    state.timer = setInterval(() => {
      state[type] = Math.min(4, state[type] + 1);
      if (type === "handshake") {
        state.handshakeExecution.currentStage = state[type] + 1;
        if (state[type] === 4) {
          state.handshakeExecution.isRunning = false;
          state.handshakeExecution.isPaused = false;
          clearInterval(state.timer);
        }
      }
      render();
    }, 850);
  } else if (command === "pause") {
    if (type === "handshake") {
      state.handshakeExecution.isRunning = false;
      state.handshakeExecution.isPaused = true;
      render();
    }
  } else if (command === "next") {
    state[type] = Math.min(4, state[type] + 1);
    if (type === "handshake") {
      state.handshakeExecution = {
        isRunning: false,
        isPaused: false,
        currentStage: state[type] + 1
      };
    }
    render();
  } else if (command === "reset") {
    state[type] = 0;
    if (type === "handshake") {
      state.handshakeExecution = { isRunning: false, isPaused: false, currentStage: 1 };
    }
    state.payload[type] = null;
    state.crack = { status: "idle", attempts: 0, running: false, plaintext: "" };
    state.labStartedAt = null;
    render();
  }
}

async function sendMessage(type) {
  if (state[type] < 4) {
    notify("Complete the final stage before sending a message.");
    return;
  }
  const message = state.message.trim();
  if (!message) {
    notify("Enter a message to send.");
    return;
  }
  if (state.sendingMessage) return;

  state.sendingMessage = true;
  state.payload[type] = null;
  state.crack = { status: "idle", attempts: 0, running: false, plaintext: "" };
  try {
    if (type === "handshake") {
      const transfer = await encryptAndDecryptMessage(message);
      state.payload.handshake = {
        alicePlaintext: message,
        ciphertext: transfer.ciphertext,
        bobPlaintext: transfer.plaintext
      };
      notify("Encrypted message sent to Bob.");
    } else if (state.mitmMode === "authenticated") {
      const transfer = await encryptAndDecryptMessage(message);
      state.payload.mitm = {
        alicePlaintext: message,
        ciphertext: transfer.ciphertext,
        malloryPlaintext: "BLOCKED — signature verification failed",
        bobPlaintext: "No payload delivered",
        bobCiphertext: "Rejected"
      };
      notify("MITM interception was blocked by signature verification.");
    } else {
      const aliceToMallory = await encryptAndDecryptMessage(message);
      const modified = state.modifiedMessage.trim() || aliceToMallory.plaintext;
      const malloryToBob = await encryptAndDecryptMessage(modified);
      state.payload.mitm = {
        alicePlaintext: message,
        ciphertext: aliceToMallory.ciphertext,
        malloryPlaintext: aliceToMallory.plaintext,
        bobPlaintext: malloryToBob.plaintext,
        bobCiphertext: malloryToBob.ciphertext
      };
      notify("Mallory intercepted and modified the message.");
    }

  } catch (error) {
    console.error("Unable to simulate encrypted message delivery.", error);
    notify("Message simulation failed. Use HTTPS or localhost and try again.");
  } finally {
    state.sendingMessage = false;
    render();
  }
}

async function attemptCiphertextCrack(ciphertext) {
  const match = ciphertext.match(/^nonce=([0-9a-f]+); data=([0-9a-f]+)$/i);
  if (!match) throw new Error("Invalid ciphertext payload.");

  const nonce = hexToBytes(match[1]);
  const encrypted = hexToBytes(match[2]);
  const attempts = 64;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const key = await crypto.subtle.generateKey(
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );
    try {
      const decrypted = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: nonce },
        key,
        encrypted
      );
      return {
        success: true,
        attempts: attempt + 1,
        plaintext: new TextDecoder().decode(decrypted)
      };
    } catch {
      // A wrong random key is expected to fail AES-GCM authentication.
    }
  }

  return { success: false, attempts, plaintext: "" };
}

async function crackCiphertext() {
  if (!state.payload.mitm?.ciphertext || state.crack.running) return;

  state.crack = { status: "running", attempts: 0, running: true, plaintext: "" };
  render();
  try {
    const result = await attemptCiphertextCrack(state.payload.mitm.ciphertext);
    state.crack = {
      status: result.success ? "success" : "failed",
      attempts: result.attempts,
      running: false,
      plaintext: result.plaintext
    };
    notify(result.success
      ? "Mallory recovered the plaintext."
      : `Mallory tested ${result.attempts} random keys; the ciphertext remained protected.`);
  } catch (error) {
    console.error("Unable to run ciphertext crack simulation.", error);
    state.crack = { status: "error", attempts: 0, running: false, plaintext: "" };
    notify("The crack simulation could not run in this browser.");
  } finally {
    render();
  }
}

function makeResult(type) {
  const mitm = type === "mitm";
  const authenticated = state.mitmMode === "authenticated";
  const elapsed = state.labStartedAt ? ((Date.now() - state.labStartedAt) / 1000).toFixed(1) + "s" : "4.2s";
  return {
    title: mitm ? "Mallory Key Swap Test" : "ECDH Lab Run #" + (Math.max(0, ...state.history.map((item) => item.id)) + 1),
    type: mitm ? "MITM" : "Handshake",
    date: new Date().toISOString().slice(0, 10),
    status: mitm ? authenticated ? "Attack Blocked" : "MITM Succeeded" : "Secure",
    duration: elapsed,
    mitmMode: type === "mitm" ? state.mitmMode : "authenticated",
    payload: state.payload[type],
    crack: type === "mitm" ? { ...state.crack } : null,
    notes: mitm
      ? authenticated
        ? "Mallory attempted key substitution. Signature/certificate verification rejected the forged key and preserved the authenticated channel."
        : "Mallory substituted the ECDH public key, decrypted Alice's plaintext, modified it, and re-encrypted it for Bob."
      : "Alice and Bob completed mutual verification and ephemeral ECDH key exchange without interference."
  };
}

function saveResult(result) {
  if (!result) return notify("Run a simulation before saving.");
  const item = { ...result, id: Math.max(0, ...state.history.map((entry) => entry.id)) + 1 };
  state.history.unshift(item);
  save(STORAGE.history, state.history);
  state.selectedResult = item;
  notify("Simulation result saved to history.");
  navigate("result");
}

function deleteHistory(id) {
  const item = state.history.find((entry) => entry.id === id);
  if (!item || !confirm(`Delete "${item.title}"?`)) return;
  state.history = state.history.filter((entry) => entry.id !== id);
  save(STORAGE.history, state.history);
  render();
  notify("Simulation record deleted.");
}

function csv(rows) {
  const header = ["id", "title", "type", "date", "status", "duration", "notes"];
  const escape = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  return [header.join(","), ...rows.map((row) => header.map((key) => escape(row[key])).join(","))].join("\n");
}

function download(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
  notify(`${filename} exported successfully.`);
}

function notify(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => toast.classList.remove("show"), 2300);
}

render();
