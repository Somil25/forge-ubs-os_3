/***************
 * FORGE OS API — Google Apps Script Web App
 * GET  ?action=stores | modules | projects | phase_rules
 * POST {action:"log_activation", ...}
 * POST {action:"add_project", ...}
 ***************/

function doGet(e) {
  if (!e) {
    return ContentService
      .createTextOutput("FORGE API is running. Use ?action=stores")
      .setMimeType(ContentService.MimeType.TEXT);
  }

  const action = (e.parameter && e.parameter.action)
    ? String(e.parameter.action).toLowerCase()
    : "";

  if (action === "stores") return json({ ok: true, data: readSheet("STORES") });
  if (action === "modules") return json({ ok: true, data: readSheet("MODULE_LIBRARY") });
  if (action === "projects") return json({ ok: true, data: readSheet("PROJECTS") });
  if (action === "phase_rules") return json({ ok: true, data: readSheet("PHASE_RULES") });

  return json({
    ok: false,
    error: "Missing/invalid action. Use: stores | modules | projects | phase_rules"
  });
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) ? e.postData.contents : "{}");
    const action = String(body.action || "").toLowerCase();

    if (action === "add_project") {
      ensureSheet("PROJECTS");
      const row = [
        body.Project_ID || ("P" + Date.now()),
        body.Project_Location || "",
        body.Phase || "",
        body.Project_Size || "",
        body.Status || "Active",
        body.Assigned_Store_ID || "",
        body.Triggered_Modules || ""
      ];
      appendRow("PROJECTS", row);
      return json({ ok: true, message: "Project added", row });
    }

    if (action === "log_activation") {
      ensureSheet("ACTIVATIONS");
      const row = [
        body.Activation_ID || ("A" + Date.now()),
        new Date().toLocaleString(),
        body.Store_ID || "",
        body.Store_Name || "",
        body.Module_ID || "",
        body.Module_Name || "",
        body.Status || "Activated",
        body.Final_Exposure || ""
      ];
      appendRow("ACTIVATIONS", row);
      return json({ ok: true, message: "Activation logged", row });
    }

    return json({ ok: false, error: "Unknown POST action" });
  } catch (err) {
    return json({ ok: false, error: "POST error: " + (err && err.message ? err.message : err) });
  }
}

/* ---------------- Helpers ---------------- */

function readSheet(name) {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(name);
  if (!sh) return [];

  const values = sh.getDataRange().getValues();
  if (!values || values.length < 2) return [];

  const headers = values[0].map(h => String(h).trim());
  const rows = values.slice(1);

  return rows
    .filter(r => r.some(c => c !== "" && c !== null))
    .map(r => {
      const obj = {};
      headers.forEach((h, i) => obj[h] = r[i]);
      return obj;
    });
}

function appendRow(name, row) {
  const sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh) throw new Error("Sheet not found: " + name);
  sh.appendRow(row);
}

function ensureSheet(name) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (sh) return;

  sh = ss.insertSheet(name);
  if (name === "ACTIVATIONS") {
    sh.appendRow(["Activation_ID","Timestamp","Store_ID","Store_Name","Module_ID","Module_Name","Status","Final_Exposure"]);
  } else if (name === "PROJECTS") {
    sh.appendRow(["Project_ID","Project_Location","Phase","Project_Size","Status","Assigned_Store_ID","Triggered_Modules"]);
  }
}

function json(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
