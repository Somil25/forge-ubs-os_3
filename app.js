// FORGE OS — Frontend logic (GitHub Pages)
const API_URL = "https://script.google.com/macros/s/AKfycbyqQb64lr9H5_3-R0rtqWD59gpu3g2MH6TBlE_ZVGTeZCT4L8APPBY_68kkFqMZBHKj/exec";

async function apiGet(action){
  const res = await fetch(`${API_URL}?action=${encodeURIComponent(action)}`);
  return res.json();
}

// CORS-safe: avoid preflight by using text/plain
async function apiPost(payload){
  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type":"text/plain;charset=utf-8" },
    body: JSON.stringify(payload)
  });
  return res.json();
}

let STORES = [];
let MODULES = [];
let PROJECTS = [];
let PHASE_RULES = [];
let selectedStore = null;

function $(sel){ return document.querySelector(sel); }
function badge(risk){ return `<span class="badge ${risk}">${risk}</span>`; }
function money(x){ x = Number(x || 0); return "₹" + x.toLocaleString("en-IN"); }
function tierRank(t){ return ({L1:1,L2:2,L3:3,L4:4}[t] || 0); }

function computeEligibleModules(store){
  const sr = Number(store.Tier_Rank || tierRank(store.Tier));
  return MODULES.filter(m => Number(m.Min_Tier_Rank || tierRank(m.Min_Tier)) <= sr);
}

function computeFinalExposure(store, mod){
  const base = Number(store.Max_Credit_Cap || 0);
  const mult = Number(store.Tier_Multiplier || 1);
  const risk = Number(mod.Category_Risk_Score || 1);
  const support = Number(mod.Brand_Support || 0);
  return Math.round((base * mult * risk) - support);
}

function avgScore(){
  const total = STORES.length || 1;
  const sum = STORES.reduce((s,x)=> s + Number(x.Performance_Score||0), 0);
  return Math.round(sum/total);
}

function renderHQ(){
  const total = STORES.length;
  const byTier = STORES.reduce((a,s)=>{ a[s.Tier] = (a[s.Tier]||0)+1; return a; }, {});
  const red = STORES.filter(s=>s.Risk_Flag==="RED");
  const top = [...STORES].sort((a,b)=>Number(b.Performance_Score)-Number(a.Performance_Score)).slice(0,3);

  $("#hq").innerHTML = `
    <div class="card">
      <div class="grid">
        <div class="kpi"><div class="label">Total UBS Stores</div><div class="value">${total}</div><div class="hint">One national rulebook</div></div>
        <div class="kpi"><div class="label">L3+ Stores</div><div class="value">${(byTier.L3||0)+(byTier.L4||0)}</div><div class="hint">Fast-track ready stores</div></div>
        <div class="kpi"><div class="label">RED Risk Alerts</div><div class="value">${red.length}</div><div class="hint">Auto-freeze triggers</div></div>
        <div class="kpi"><div class="label">Avg Performance</div><div class="value">${avgScore()}</div><div class="hint">Audit + turns + training</div></div>
      </div>
    </div>

    <div class="two">
      <div class="card">
        <div class="row">
          <div>
            <div style="font-weight:950;">Tier Distribution</div>
            <div class="muted">Growth rights are performance-based (not negotiation).</div>
          </div>
        </div>
        <table>
          <thead><tr><th>Tier</th><th>Stores</th></tr></thead>
          <tbody>
            ${["L1","L2","L3","L4"].map(t=>`<tr><td><b>${t}</b></td><td>${byTier[t]||0}</td></tr>`).join("")}
          </tbody>
        </table>
      </div>

      <div class="card">
        <div style="font-weight:950; margin-bottom:10px;">RED Alerts (Auto Freeze)</div>
        <table>
          <thead><tr><th>Store</th><th>City</th><th>Slow Movers %</th></tr></thead>
          <tbody>
            ${red.length ? red.map(s=>`<tr><td>${s.Store_Name}</td><td>${s.City}</td><td>${s.Slow_Mover_Percent}</td></tr>`).join("")
              : `<tr><td colspan="3" class="muted">No RED alerts</td></tr>`
            }
          </tbody>
        </table>

        <div style="font-weight:950; margin:14px 0 10px;">Top Performers</div>
        <table>
          <thead><tr><th>Store</th><th>Tier</th><th>Score</th></tr></thead>
          <tbody>
            ${top.map(s=>`<tr><td>${s.Store_Name}</td><td>${s.Tier}</td><td>${s.Performance_Score}</td></tr>`).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderDealer(){
  const rows = STORES.map(s=>`
    <tr>
      <td><button class="btn primary" onclick="selectStore('${s.Store_ID}')">${s.Store_Name}</button></td>
      <td>${s.City}</td>
      <td><b>${s.Tier}</b></td>
      <td>${badge(s.Risk_Flag)}</td>
      <td>${s.Performance_Score}</td>
      <td>${s.Slow_Mover_Percent}</td>
    </tr>
  `).join("");

  const detail = selectedStore ? renderStoreDetail(selectedStore) : `<div class="muted">Select a store to open Dealer Profile.</div>`;

  $("#dealer").innerHTML = `
    <div class="card">
      <div class="row">
        <div>
          <div style="font-weight:950;">Dealer View</div>
          <div class="muted">Pick a store → show governed expansion + capital safety.</div>
        </div>
        <div class="row-left">
          <button class="btn" onclick="goTab('hq')">Back to HQ</button>
        </div>
      </div>
      <table>
        <thead><tr><th>Store</th><th>City</th><th>Tier</th><th>Risk</th><th>Score</th><th>Slow Movers %</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>

    <div class="card">${detail}</div>
  `;
}

function renderStoreDetail(store){
  const eligible = computeEligibleModules(store);
  return `
    <div class="row">
      <div>
        <div style="font-weight:950;">Dealer Profile — ${store.Store_Name}</div>
        <div class="muted">${store.City}, ${store.State} • Tier <b>${store.Tier}</b> • ${badge(store.Risk_Flag)}</div>
      </div>
      <div class="row-left">
        <button class="btn primary" onclick="goTab('modules')">View Eligible Modules</button>
      </div>
    </div>

    <div class="grid" style="margin-top:12px;">
      <div class="kpi"><div class="label">Performance Score</div><div class="value">${store.Performance_Score}</div></div>
      <div class="kpi"><div class="label">Max Credit Cap</div><div class="value">${money(store.Max_Credit_Cap)}</div></div>
      <div class="kpi"><div class="label">Tier Multiplier</div><div class="value">${store.Tier_Multiplier}</div></div>
      <div class="kpi"><div class="label">Slow Movers %</div><div class="value">${store.Slow_Mover_Percent}</div></div>
    </div>

    <div class="toast">
      ${store.Risk_Flag==="RED"
        ? `<b>⚠ System Action:</b> Credit Freeze Enabled. New exposure blocked until slow movers recover.`
        : `<b>✅ System Action:</b> Growth unlocked. Eligible modules are rule-based (Tier + Risk).`
      }
      <div class="muted" style="margin-top:6px;">Eligible modules: <b>${eligible.length}</b></div>
    </div>
  `;
}

function renderModules(){
  const store = selectedStore || STORES.find(s=>s.Store_ID==="S1") || STORES[0];
  const eligible = store ? computeEligibleModules(store) : MODULES;

  const rows = eligible.map(m=>{
    const exposure = store ? computeFinalExposure(store, m) : 0;
    const blocked = store && store.Risk_Flag==="RED";
    return `
      <tr>
        <td>
          <b>${m.Module_Name}</b>
          <div class="muted">Min Tier: ${m.Min_Tier} • Phase: ${m.Phase}</div>
        </td>
        <td>${money(m.SKU_Basket_Value)}</td>
        <td>${m.Category_Risk_Score}</td>
        <td>${money(m.Brand_Support)}</td>
        <td>${store ? money(exposure) : "-"}</td>
        <td>${blocked ? `<span class="badge RED">BLOCKED</span>` : `<span class="badge GREEN">ELIGIBLE</span>`}</td>
        <td>
          <button class="btn ${blocked ? "danger" : "primary"}" ${blocked ? "disabled" : ""} onclick="activateModule('${m.Module_ID}')">
            ${blocked ? "Frozen" : "Activate"}
          </button>
        </td>
      </tr>
    `;
  }).join("");

  $("#modules").innerHTML = `
    <div class="card">
      <div class="row">
        <div>
          <div style="font-weight:950;">Modules Marketplace</div>
          <div class="muted">Eligibility + credit exposure for: <b>${store ? store.Store_Name : "—"}</b></div>
        </div>
        <div class="row-left">
          <button class="btn" onclick="goTab('dealer')">Back to Dealer</button>
        </div>
      </div>
    </div>

    <div class="card">
      <table>
        <thead>
          <tr>
            <th>Module</th>
            <th>SKU Basket</th>
            <th>Risk</th>
            <th>Brand Support</th>
            <th>Final Exposure</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>${rows || `<tr><td colspan="7" class="muted">No eligible modules</td></tr>`}</tbody>
      </table>

      <div class="toast" style="margin-top:12px;">
        <b>Credit Engine:</b>
        <div class="muted">(Max Credit Cap × Tier Multiplier × Category Risk Score) − Brand Support</div>
      </div>

      <div id="actMsg" class="muted" style="margin-top:10px;"></div>
    </div>
  `;
}

async function activateModule(moduleId){
  const store = selectedStore || STORES.find(s=>s.Store_ID==="S1") || STORES[0];
  const mod = MODULES.find(m=>m.Module_ID===moduleId);
  if(!store || !mod) return;

  const exposure = computeFinalExposure(store, mod);

  const payload = {
    action: "log_activation",
    Activation_ID: "A" + Date.now(),
    Store_ID: store.Store_ID,
    Store_Name: store.Store_Name,
    Module_ID: mod.Module_ID,
    Module_Name: mod.Module_Name,
    Status: "Activated",
    Final_Exposure: exposure
  };

  try{
    const res = await apiPost(payload);
    $("#actMsg").textContent = res.ok
      ? `✅ Activated "${mod.Module_Name}" for ${store.Store_Name} • Exposure: ${money(exposure)} (logged)`
      : `❌ Could not log activation: ${res.error || "Unknown error"}`;

    if(res.ok){
      await loadAll();
      renderHQ();
    }
  }catch(err){
    $("#actMsg").textContent = `❌ Activation failed (check API deploy access).`;
  }
}

function renderGrid(){
  const rows = PROJECTS.map(p=>`
    <tr>
      <td><b>${p.Project_ID}</b><div class="muted">${p.Project_Location} • ${p.Project_Size}</div></td>
      <td>${p.Phase}</td>
      <td>${p.Status}</td>
      <td>${p.Assigned_Store_ID || "-"}</td>
      <td>${p.Triggered_Modules || "-"}</td>
    </tr>
  `).join("");

  $("#grid").innerHTML = `
    <div class="card">
      <div class="row">
        <div>
          <div style="font-weight:950;">Project Bharat Grid</div>
          <div class="muted">Add a project → phase triggers modules + assigns dealer.</div>
        </div>
        <div class="row-left">
          <button class="btn" onclick="goTab('hq')">Back to HQ</button>
        </div>
      </div>
    </div>

    <div class="card">
      <div style="font-weight:950; margin-bottom:10px;">Add Project</div>
      <div class="row-left">
        <input id="loc" placeholder="Location (e.g., Nagpur)" />
        <select id="phase">
          <option>Foundation</option>
          <option>Structure</option>
          <option>Finish</option>
        </select>
        <select id="size">
          <option>G+1</option>
          <option>G+2</option>
          <option>Commercial</option>
        </select>
        <button class="btn primary" onclick="addProject()">Submit</button>
      </div>
      <div id="msg" class="muted" style="margin-top:10px;"></div>
    </div>

    <div class="card">
      <div style="font-weight:950; margin-bottom:10px;">Active Projects</div>
      <table>
        <thead><tr><th>Project</th><th>Phase</th><th>Status</th><th>Assigned Store</th><th>Triggered Modules</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="5" class="muted">No projects</td></tr>`}</tbody>
      </table>
    </div>
  `;
}

async function addProject(){
  const loc = ($("#loc").value || "").trim();
  const phase = $("#phase").value;
  const size = $("#size").value;

  if(!loc){
    $("#msg").textContent = "❌ Please enter a location.";
    return;
  }

  const match = STORES.find(s => (s.City||"").toLowerCase() === loc.toLowerCase());
  const assigned = match ? match.Store_ID : "S3";

  const pr = PHASE_RULES.find(r => (r.Phase||"") === phase);
  const triggered = pr ? pr.Triggered_Modules : "";

  const payload = {
    action: "add_project",
    Project_ID: "P" + Date.now(),
    Project_Location: loc,
    Phase: phase,
    Project_Size: size,
    Status: "Active",
    Assigned_Store_ID: assigned,
    Triggered_Modules: triggered
  };

  try{
    const res = await apiPost(payload);
    $("#msg").textContent = res.ok ? "✅ Project added & demand triggered (logged)." : ("❌ " + (res.error||"Unknown error"));
  }catch(err){
    $("#msg").textContent = "❌ Project submit failed (check API deploy access).";
    return;
  }

  await loadAll();
  renderGrid();
}

function goTab(tab){
  document.querySelectorAll(".screen").forEach(s=>s.hidden=true);
  $("#" + tab).hidden = false;

  document.querySelectorAll(".tab").forEach(b=>{
    b.classList.remove("active");
    b.setAttribute("aria-selected", "false");
  });
  const active = document.querySelector(`.tab[data-tab="${tab}"]`);
  active.classList.add("active");
  active.setAttribute("aria-selected", "true");

  if(tab==="hq") renderHQ();
  if(tab==="dealer") renderDealer();
  if(tab==="modules") renderModules();
  if(tab==="grid") renderGrid();
}

window.selectStore = function(id){
  selectedStore = STORES.find(s=>s.Store_ID===id) || null;
  renderDealer();
};

async function loadAll(){
  const s = await apiGet("stores"); STORES = s.data || [];
  const m = await apiGet("modules"); MODULES = m.data || [];
  const p = await apiGet("projects"); PROJECTS = p.data || [];
  const r = await apiGet("phase_rules"); PHASE_RULES = r.data || [];
}

function wireTabs(){
  document.querySelectorAll(".tab").forEach(btn=>{
    btn.addEventListener("click", ()=> goTab(btn.dataset.tab));
  });
}

(async function init(){
  $("#buildStamp").textContent = new Date().toLocaleString("en-IN");
  wireTabs();

  try{
    await loadAll();
    goTab("hq");
  }catch(err){
    document.querySelector(".wrap").innerHTML = `
      <div class="card">
        <div style="font-weight:950; color: var(--bad);">Setup required</div>
        <p class="muted">Backend not reachable. Check Apps Script deployment access = <code>Anyone</code>.</p>
        <p class="muted">Error: <code>${String(err.message||err)}</code></p>
      </div>
    `;
  }
})();

// Ensure inline onclick works everywhere
window.activateModule = activateModule;
window.addProject = addProject;
