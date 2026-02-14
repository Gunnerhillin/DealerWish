import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || "noreply@dealerwish.com";
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

interface Vehicle {
  year: number;
  make: string;
  model: string;
  trim?: string;
  price?: number;
  mileage?: number;
}

type MatchType = "Exact" | "Close" | "Partial";

function getMatchTypeColor(matchType: string): string {
  switch (matchType) {
    case "exact":
      return "#10b981";
    case "close":
      return "#f59e0b";
    case "partial":
      return "#6b7280";
    default:
      return "#3b82f6";
  }
}

function getMatchTypeLabel(matchType: string): MatchType {
  const labels: Record<string, MatchType> = {
    exact: "Exact",
    close: "Close",
    partial: "Partial",
  };
  return labels[matchType] || "Partial";
}

function formatPrice(price?: number): string {
  if (!price) return "Price not available";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
  }).format(price);
}

function formatMileage(mileage?: number): string {
  if (!mileage) return "Mileage not available";
  return new Intl.NumberFormat("en-US").format(mileage) + " mi";
}

export async function sendMatchEmail(
  to: string,
  salespersonName: string,
  customerName: string,
  vehicle: Vehicle,
  matchScore: number,
  matchType: string,
  wishId: string
): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const matchTypeLabel = getMatchTypeLabel(matchType);
  const matchTypeColor = getMatchTypeColor(matchType);
  const viewUrl = `${SITE_URL}/wishes/${wishId}`;

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      background: #0f172a;
      color: #e2e8f0;
      margin: 0;
      padding: 20px;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background: #1e293b;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);
    }
    .header {
      background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
      padding: 40px 20px;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      font-size: 28px;
      color: white;
      font-weight: 700;
    }
    .content {
      padding: 40px;
    }
    .greeting {
      font-size: 16px;
      margin-bottom: 30px;
      line-height: 1.6;
    }
    .match-badge {
      display: inline-block;
      background: ${matchTypeColor};
      color: white;
      padding: 4px 12px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      margin-bottom: 20px;
    }
    .vehicle-card {
      background: #0f172a;
      border-left: 4px solid #3b82f6;
      padding: 20px;
      border-radius: 8px;
      margin: 20px 0;
    }
    .vehicle-title {
      font-size: 20px;
      font-weight: 600;
      color: white;
      margin: 0 0 15px 0;
    }
    .vehicle-detail {
      display: flex;
      justify-content: space-between;
      padding: 8px 0;
      border-bottom: 1px solid #334155;
      font-size: 14px;
    }
    .vehicle-detail:last-child {
      border-bottom: none;
    }
    .detail-label {
      color: #94a3b8;
      font-weight: 500;
    }
    .detail-value {
      color: #e2e8f0;
      font-weight: 600;
    }
    .match-score {
      background: #0f172a;
      padding: 20px;
      border-radius: 8px;
      margin: 20px 0;
      text-align: center;
    }
    .score-label {
      color: #94a3b8;
      font-size: 12px;
      text-transform: uppercase;
      font-weight: 600;
      margin-bottom: 8px;
    }
    .score-value {
      font-size: 36px;
      font-weight: 700;
      color: #3b82f6;
    }
    .customer-info {
      background: #0f172a;
      padding: 15px;
      border-radius: 8px;
      margin: 20px 0;
      font-size: 14px;
    }
    .customer-label {
      color: #94a3b8;
      font-size: 12px;
    }
    .customer-name {
      color: white;
      font-weight: 600;
    }
    .cta-button {
      display: inline-block;
      background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
      color: white;
      padding: 14px 32px;
      border-radius: 8px;
      text-decoration: none;
      font-weight: 600;
      margin: 30px 0;
      text-align: center;
    }
    .footer {
      background: #0f172a;
      padding: 20px;
      text-align: center;
      font-size: 12px;
      color: #64748b;
      border-top: 1px solid #334155;
    }
    .footer a {
      color: #3b82f6;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🚗 Vehicle Match Found!</h1>
    </div>

    <div class="content">
      <div class="greeting">
        Hi ${salespersonName},<br>
        <br>
        A new vehicle has been identified that matches a wishlist from <strong>${customerName}</strong>. Check the details below.
      </div>

      <div class="match-badge">${matchTypeLabel} Match</div>

      <div class="vehicle-card">
        <h2 class="vehicle-title">${vehicle.year} ${vehicle.make} ${vehicle.model}</h2>
        ${vehicle.trim ? `<div class="vehicle-detail"><span class="detail-label">Trim</span><span class="detail-value">${vehicle.trim}</span></div>` : ""}
        ${vehicle.price ? `<div class="vehicle-detail"><span class="detail-label">Price</span><span class="detail-value">${formatPrice(vehicle.price)}</span></div>` : ""}
        ${vehicle.mileage ? `<div class="vehicle-detail"><span class="detail-label">Mileage</span><span class="detail-value">${formatMileage(vehicle.mileage)}</span></div>` : ""}
      </div>

      <div class="match-score">
        <div class="score-label">Match Score</div>
        <div class="score-value">${matchScore}%</div>
      </div>

      <div class="customer-info">
        <div class="customer-label">Customer</div>
        <div class="customer-name">${customerName}</div>
      </div>

      <center>
        <a href="${viewUrl}" class="cta-button">View in Dashboard →</a>
      </center>
    </div>

    <div class="footer">
      <p>DealerWish © 2024. All rights reserved.<br>
      <a href="${SITE_URL}">Visit Dashboard</a> | <a href="${SITE_URL}/help">Help Center</a></p>
    </div>
  </div>
</body>
</html>
  `;

  try {
    const response = await resend.emails.send({
      from: FROM_EMAIL,
      to,
      subject: `🚗 Match Found: ${vehicle.year} ${vehicle.make} ${vehicle.model} for ${customerName}`,
      html: htmlContent,
    });

    if (response.error) {
      return {
        success: false,
        error: response.error.message,
      };
    }

    return {
      success: true,
      messageId: response.data?.id,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to send email",
    };
  }
}

export async function sendMatchDigest(
  to: string,
  salespersonName: string,
  matches: Array<{
    customerName: string;
    vehicle: Vehicle;
    matchScore: number;
    matchType: string;
    wishId: string;
  }>
): Promise<{ success: boolean; error?: string }> {
  if (matches.length === 0) {
    return {
      success: false,
      error: "No matches to send",
    };
  }

  const matchCount = matches.length;
  const matchRows = matches
    .map((match) => {
      const matchTypeLabel = getMatchTypeLabel(match.matchType);
      const matchTypeColor = getMatchTypeColor(match.matchType);
      const viewUrl = `${SITE_URL}/wishes/${match.wishId}`;

      return `
        <tr>
          <td style="padding: 15px; border-bottom: 1px solid #334155;">
            <strong style="color: white;">${match.vehicle.year} ${match.vehicle.make} ${match.vehicle.model}</strong><br>
            <span style="color: #94a3b8; font-size: 12px;">${match.customerName}</span>
          </td>
          <td style="padding: 15px; border-bottom: 1px solid #334155; text-align: center;">
            <span style="display: inline-block; background: ${matchTypeColor}; color: white; padding: 4px 10px; border-radius: 4px; font-size: 12px; font-weight: 600;">${matchTypeLabel}</span>
          </td>
          <td style="padding: 15px; border-bottom: 1px solid #334155; text-align: center; color: #3b82f6; font-weight: 600;">
            ${match.matchScore}%
          </td>
          <td style="padding: 15px; border-bottom: 1px solid #334155; text-align: center;">
            <a href="${viewUrl}" style="color: #3b82f6; text-decoration: none; font-weight: 600;">View →</a>
          </td>
        </tr>
      `;
    })
    .join("");

  const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      background: #0f172a;
      color: #e2e8f0;
      margin: 0;
      padding: 20px;
    }
    .container {
      max-width: 700px;
      margin: 0 auto;
      background: #1e293b;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);
    }
    .header {
      background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
      padding: 40px 20px;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      font-size: 28px;
      color: white;
      font-weight: 700;
    }
    .content {
      padding: 40px;
    }
    .greeting {
      font-size: 16px;
      margin-bottom: 30px;
      line-height: 1.6;
    }
    .matches-table {
      width: 100%;
      border-collapse: collapse;
      margin: 20px 0;
      background: #0f172a;
      border-radius: 8px;
      overflow: hidden;
    }
    .matches-table th {
      background: #1e293b;
      padding: 15px;
      text-align: left;
      color: #94a3b8;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      border-bottom: 2px solid #334155;
    }
    .cta-button {
      display: inline-block;
      background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
      color: white;
      padding: 14px 32px;
      border-radius: 8px;
      text-decoration: none;
      font-weight: 600;
      margin: 30px 0;
      text-align: center;
    }
    .footer {
      background: #0f172a;
      padding: 20px;
      text-align: center;
      font-size: 12px;
      color: #64748b;
      border-top: 1px solid #334155;
    }
    .footer a {
      color: #3b82f6;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📊 ${matchCount} New Vehicle Match${matchCount > 1 ? "es" : ""} Found!</h1>
    </div>

    <div class="content">
      <div class="greeting">
        Hi ${salespersonName},<br>
        <br>
        ${matchCount} new vehicle${matchCount > 1 ? "s have" : " has"} been identified that match customer wishlists. Review them below.
      </div>

      <table class="matches-table">
        <thead>
          <tr>
            <th>Vehicle & Customer</th>
            <th>Type</th>
            <th>Match</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          ${matchRows}
        </tbody>
      </table>

      <center>
        <a href="${SITE_URL}/matches" class="cta-button">View All Matches →</a>
      </center>
    </div>

    <div class="footer">
      <p>DealerWish © 2024. All rights reserved.<br>
      <a href="${SITE_URL}">Visit Dashboard</a> | <a href="${SITE_URL}/help">Help Center</a></p>
    </div>
  </div>
</body>
</html>
  `;

  try {
    const response = await resend.emails.send({
      from: FROM_EMAIL,
      to,
      subject: `📊 ${matchCount} New Vehicle Matches Found`,
      html: htmlContent,
    });

    if (response.error) {
      return {
        success: false,
        error: response.error.message,
      };
    }

    return {
      success: true,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to send email",
    };
  }
}
