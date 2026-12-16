export type LeadPayload = {
  name: string;
  email: string;
  phone?: string;
  message: string;
  source: string;
};

/**
 * Sends a lead to CRM.
 * - hubspot: uses Private App token (CRM_HUBSPOT_TOKEN) → Contacts API
 * - bitrix24: posts to inbound webhook URL (CRM_WEBHOOK_URL) — needs paid/trial REST
 * - generic: POST JSON to CRM_WEBHOOK_URL
 */
export async function sendLeadToCrm(lead: LeadPayload): Promise<{
  ok: boolean;
  mode: "crm" | "local";
  detail?: string;
}> {
  const provider = (process.env.CRM_PROVIDER || "hubspot").toLowerCase();
  const hubspotToken = process.env.CRM_HUBSPOT_TOKEN?.trim();
  const webhookUrl = process.env.CRM_WEBHOOK_URL?.trim();

  if (provider === "hubspot") {
    if (!hubspotToken) {
      return {
        ok: true,
        mode: "local",
        detail: "CRM_HUBSPOT_TOKEN not set — lead saved locally only",
      };
    }

    const [firstname, ...rest] = lead.name.trim().split(/\s+/);
    const lastname = rest.join(" ") || "Lead";

    const res = await fetch("https://api.hubapi.com/crm/v3/objects/contacts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${hubspotToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        properties: {
          email: lead.email,
          firstname,
          lastname,
          phone: lead.phone || "",
          // Standard contact props only; message stored via note below if create succeeds
          lifecyclestage: "lead",
          hs_lead_status: "NEW",
        },
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      // 409 = contact already exists — still treat as success for demo
      if (res.status === 409) {
        return { ok: true, mode: "crm", detail: "Contact already exists in HubSpot" };
      }
      return {
        ok: false,
        mode: "crm",
        detail: `HubSpot HTTP ${res.status}: ${text.slice(0, 200)}`,
      };
    }

    const created = (await res.json()) as { id?: string };
    if (created.id && lead.message) {
      await fetch("https://api.hubapi.com/crm/v3/objects/notes", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${hubspotToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          properties: {
            hs_timestamp: Date.now().toString(),
            hs_note_body: `${lead.message}\n\nSource: ${lead.source}`,
          },
          associations: [
            {
              to: { id: created.id },
              types: [
                {
                  associationCategory: "HUBSPOT_DEFINED",
                  associationTypeId: 202,
                },
              ],
            },
          ],
        }),
      }).catch(() => null);
    }

    return { ok: true, mode: "crm" };
  }

  if (!webhookUrl) {
    return {
      ok: true,
      mode: "local",
      detail: "CRM_WEBHOOK_URL not set — lead saved locally",
    };
  }

  let body: unknown = lead;
  if (provider === "bitrix24") {
    body = {
      fields: {
        TITLE: `Website lead — ${lead.name}`,
        NAME: lead.name,
        EMAIL: [{ VALUE: lead.email, VALUE_TYPE: "WORK" }],
        PHONE: lead.phone ? [{ VALUE: lead.phone, VALUE_TYPE: "WORK" }] : undefined,
        COMMENTS: lead.message,
        SOURCE_ID: "WEB",
        SOURCE_DESCRIPTION: lead.source,
      },
    };
  }

  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    return { ok: false, mode: "crm", detail: `CRM HTTP ${res.status}: ${text.slice(0, 200)}` };
  }

  return { ok: true, mode: "crm" };
}
