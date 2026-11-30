/**
 * Kwontified website: contact form requests -> this Google Sheet, plus an email to the team.
 *
 * Paste this into "Kwontified Website - Contact Form Requests" (Extensions > Apps Script), replacing
 * what is there. Set SECRET below to a long random string, then Deploy > New deployment > Web app:
 * Execute as "Me", Who has access "Anyone". In Vercel (project kwontified-website-1.3 > Settings >
 * Environment Variables, Production) add:
 *   CONTACT_SHEET_WEBHOOK_URL = the web app URL (ends in /exec)
 *   SHEET_WEBHOOK_SECRET      = the same SECRET as below (mark it Sensitive)
 * and redeploy. The first deployment asks you to allow the script to edit the sheet and send email.
 * After editing this file later: Deploy > Manage deployments > Edit > Version: New version, so the
 * URL stays the same.
 *
 * What it does for every request the site sends (scripts: app/api/contact/route.ts, app/api/_lib/sinks.ts):
 *  1. Adds a row. Each value goes under its column heading in row 1, so columns can be moved or
 *     added (Owner, Status and Notes are left empty for the team). A heading this script needs and
 *     cannot find is added at the end of row 1.
 *  2. Emails NOTIFY ("New marketplace review request: Name, Company") from the account that
 *     deployed the script, with Reply-To set to the visitor, so the team can answer from the inbox.
 *     Set NOTIFY = "" to stop the email (for example if the site later sends it through Resend).
 * It answers "ok" only once the row is saved; the site tells the visitor the request failed otherwise.
 */
const SECRET = "replace-with-a-long-random-string";
const NOTIFY = "contact@kwontified.com";
const SHEET_ID = 1373389184; // the tab the requests go to (the "gid" in the sheet's address)

// the site's field -> the column heading in row 1
const COLUMNS = [
  ["timestamp", "Timestamp (UTC)"],
  ["first_name", "First name"],
  ["last_name", "Last name"],
  ["email", "Work email"],
  ["job_title", "Job title"],
  ["company", "Company or brand"],
  ["website", "Brand website"],
  ["channels", "Where you sell today"],
  ["revenue", "Annual ecommerce revenue"],
  ["goal", "Primary goal"],
  ["notes", "What are you trying to achieve?"],
  ["page", "Page submitted from"],
  ["utm", "UTM source / medium / campaign"],
  ["country", "Country"],
  ["finder", "Case finder answers"],
  ["from", "Page before the form"],
];

function doPost(e) {
  let d;
  try {
    d = JSON.parse(e.postData.contents);
  } catch (err) {
    return answer("bad request");
  }
  if (!SECRET || SECRET === "replace-with-a-long-random-string" || d.secret !== SECRET) return answer("forbidden");

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const book = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = book.getSheets().filter((s) => s.getSheetId() === SHEET_ID)[0] || book.getSheets()[0];
    const width = Math.max(sheet.getLastColumn(), 1);
    const head = sheet.getRange(1, 1, 1, width).getValues()[0].map((h) => String(h).trim());
    COLUMNS.forEach(([, h]) => {
      if (head.indexOf(h) < 0) {
        head.push(h);
        sheet.getRange(1, head.length).setValue(h);
      }
    });
    sheet.appendRow(head.map((h) => {
      const c = COLUMNS.filter((x) => x[1] === h)[0];
      return c ? cell(d[c[0]]) : "";
    }));
  } finally {
    lock.releaseLock();
  }

  // the row is saved; a failed email is logged (Executions) and never loses the request
  if (NOTIFY) {
    try {
      notify(d);
    } catch (err) {
      console.error("notification email failed: " + err);
    }
  }
  return answer("ok");
}

function notify(d) {
  const name = [d.first_name, d.last_name].filter(String).join(" ") || d.email || "Website visitor";
  const rows = COLUMNS.filter(([k]) => k !== "timestamp" && String(d[k] || "").trim()).map(([k, h]) => [h, String(d[k])]);
  const sheetUrl = SpreadsheetApp.getActiveSpreadsheet().getUrl();
  const options = {
    to: NOTIFY,
    subject: "New marketplace review request: " + name + (d.company ? ", " + d.company : ""),
    name: "Kwontified website",
    body: rows.map(([h, v]) => h + ": " + v).join("\n") + "\n\nReply to this email to answer " + name + " directly.\nAll requests: " + sheetUrl,
    htmlBody:
      '<div style="font-family:Helvetica,Arial,sans-serif;color:#262524;font-size:15px;line-height:1.5">' +
      '<p style="margin:0 0 16px;font-size:20px;color:#102A4C">New marketplace review request</p>' +
      '<table cellpadding="0" cellspacing="0" style="border-collapse:collapse">' +
      rows.map(([h, v]) => '<tr><td style="padding:6px 18px 6px 0;color:#626366;vertical-align:top;white-space:nowrap">' + esc(h) +
        '</td><td style="padding:6px 0;white-space:pre-wrap">' + esc(v) + "</td></tr>").join("") +
      '</table><p style="margin:20px 0 0;color:#626366">Reply to this email to answer ' + esc(name) +
      ' directly. <a href="' + sheetUrl + '">All requests</a></p></div>',
  };
  // Reply-To only for an address that looks like one (the site checks it too)
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(d.email || ""))) options.replyTo = d.email;
  MailApp.sendEmail(options);
}

// a leading apostrophe stops Sheets from running anything a visitor typed as a formula
function cell(v) {
  const s = v === undefined || v === null ? "" : String(v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function answer(text) {
  return ContentService.createTextOutput(text);
}
