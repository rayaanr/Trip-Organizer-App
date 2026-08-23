import type { MemberSummaryData } from "@/lib/reports/member-summary";
import type { GroupBroadcastData } from "@/lib/reports/group-broadcast";

function escapeHtml(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fmt(amount: number) {
  return amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(date: Date | string) {
  return new Date(date).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

const BASE_STYLE = `
  * { box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
    color: #1f2430;
    background: #ffffff;
    margin: 0;
    padding: 32px;
  }
  .header { border-bottom: 3px solid #d9772b; padding-bottom: 12px; margin-bottom: 20px; }
  .header h1 { margin: 0 0 4px; font-size: 22px; }
  .header p { margin: 0; color: #6b7280; font-size: 13px; }
  .section { margin-bottom: 20px; }
  .section h2 {
    font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em;
    color: #6b7280; margin: 0 0 8px; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px;
  }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { text-align: left; padding: 6px 4px; border-bottom: 1px solid #f0f0f0; }
  th { color: #6b7280; font-weight: 600; font-size: 11px; text-transform: uppercase; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .badge {
    display: inline-block; background: #fef3e7; color: #92400e; border-radius: 999px;
    padding: 1px 8px; font-size: 11px; margin-left: 6px;
  }
  .balance-row { font-weight: 700; font-size: 16px; }
  .muted { color: #6b7280; }
  .footer { margin-top: 28px; font-size: 11px; color: #9ca3af; }
`;

export function renderMemberSummaryHtml(data: MemberSummaryData): string {
  const { member, session, charges, payments, groupMemberships, taskAssignments, balance } = data;

  const chargeRows = charges
    .map(
      (c) => `
      <tr>
        <td>${escapeHtml(c.componentName)}${c.coveredBySponsor ? `<span class="badge">Covered by ${escapeHtml(c.payerName)}</span>` : ""}</td>
        <td class="num">${fmt(c.amount)}</td>
      </tr>`,
    )
    .join("");

  const paymentRows = payments
    .map(
      (p) => `
      <tr>
        <td>${fmtDate(p.date)}${p.method ? ` — ${escapeHtml(p.method)}` : ""}</td>
        <td class="num">${fmt(p.amount)}</td>
      </tr>`,
    )
    .join("");

  const groupItems = groupMemberships
    .map(
      (g) =>
        `<li>${escapeHtml(g.definitionName)}: ${escapeHtml(g.valueLabel)}${g.relationLabel ? ` — ${escapeHtml(g.relationLabel)}` : ""}</li>`,
    )
    .join("");

  const taskItems = taskAssignments
    .map((t) => `<li>${escapeHtml(t.title)} <span class="muted">(${escapeHtml(t.status.replace("_", " "))})</span></li>`)
    .join("");

  return `<!doctype html>
<html>
<head><meta charset="utf-8" /><style>${BASE_STYLE}</style></head>
<body>
  <div class="header">
    <h1>${escapeHtml(member.fullName)}</h1>
    <p>${escapeHtml(session.name)} (${session.year})</p>
  </div>

  <div class="section">
    <h2>Balance</h2>
    <table>
      <tr><td>Total charged</td><td class="num">${fmt(balance.totalCharged)}</td></tr>
      <tr><td>Total paid</td><td class="num">${fmt(balance.totalPaid)}</td></tr>
      <tr class="balance-row"><td>Balance due</td><td class="num">${fmt(balance.balance)}</td></tr>
    </table>
  </div>

  <div class="section">
    <h2>Charges</h2>
    ${charges.length ? `<table>${chargeRows}</table>` : `<p class="muted">No charges computed.</p>`}
  </div>

  <div class="section">
    <h2>Payment History</h2>
    ${payments.length ? `<table>${paymentRows}</table>` : `<p class="muted">No payments recorded.</p>`}
  </div>

  <div class="section">
    <h2>Group Memberships</h2>
    ${groupItems ? `<ul>${groupItems}</ul>` : `<p class="muted">Not assigned to any groups.</p>`}
  </div>

  <div class="section">
    <h2>Task Responsibilities</h2>
    ${taskItems ? `<ul>${taskItems}</ul>` : `<p class="muted">No tasks assigned.</p>`}
  </div>

  <div class="footer">Generated ${fmtDate(new Date())}</div>
</body>
</html>`;
}

export function renderGroupBroadcastHtml(data: GroupBroadcastData): string {
  const { session, groupDefinitionName, groupValueLabel, members, responsibilities } = data;

  const memberRows = members
    .map(
      (m) => `
      <tr>
        <td>${escapeHtml(m.fullName)}${m.relationLabel ? `<span class="badge">${escapeHtml(m.relationLabel)}</span>` : ""}</td>
        <td>${escapeHtml(m.pickupLocation) || '<span class="muted">—</span>'}</td>
      </tr>`,
    )
    .join("");

  return `<!doctype html>
<html>
<head><meta charset="utf-8" /><style>${BASE_STYLE}</style></head>
<body>
  <div class="header">
    <h1>${escapeHtml(groupDefinitionName)}: ${escapeHtml(groupValueLabel)}</h1>
    <p>${escapeHtml(session.name)} (${session.year})${session.location ? ` — ${escapeHtml(session.location)}` : ""}</p>
  </div>

  ${
    responsibilities.length
      ? `<div class="section">
          <h2>Responsibilit${responsibilities.length === 1 ? "y" : "ies"}</h2>
          ${responsibilities
            .map(
              (r) => `
          <p><strong>${escapeHtml(r.title)}</strong> <span class="muted">(${escapeHtml(r.status.replace("_", " "))})</span></p>
          ${r.description ? `<p class="muted">${escapeHtml(r.description)}</p>` : ""}`,
            )
            .join("")}
        </div>`
      : ""
  }

  <div class="section">
    <h2>Members (${members.length})</h2>
    ${
      members.length
        ? `<table>
            <tr><th>Name</th><th>Pickup</th></tr>
            ${memberRows}
          </table>`
        : `<p class="muted">No members assigned to this group yet.</p>`
    }
  </div>

  <div class="footer">Generated ${fmtDate(new Date())}</div>
</body>
</html>`;
}
