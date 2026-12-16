import { promises as fs } from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { sendLeadToCrm } from "@/lib/crm";
import { getDataDir } from "@/lib/store-path";

async function saveLeadLocal(lead: Record<string, unknown>) {
  const dir = getDataDir();
  const leadsFile = path.join(dir, "leads.json");
  await fs.mkdir(dir, { recursive: true });
  let existing: unknown[] = [];
  try {
    existing = JSON.parse(await fs.readFile(leadsFile, "utf8")) as unknown[];
  } catch {
    existing = [];
  }
  existing.unshift({ ...lead, createdAt: new Date().toISOString() });
  await fs.writeFile(leadsFile, JSON.stringify(existing, null, 2), "utf8");
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      phone?: string;
      message?: string;
    };

    const name = body.name?.trim();
    const email = body.email?.trim();
    const message = body.message?.trim();
    const phone = body.phone?.trim();

    if (!name || !email || !message) {
      return NextResponse.json({ error: "Name, email, and message are required" }, { status: 400 });
    }

    const lead = {
      name,
      email,
      phone,
      message,
      source: "booking-demo-contact",
    };

    await saveLeadLocal(lead);
    const crm = await sendLeadToCrm(lead);

    if (!crm.ok) {
      return NextResponse.json(
        {
          ok: true,
          savedLocally: true,
          crmSynced: false,
          warning: crm.detail,
        },
        { status: 200 },
      );
    }

    return NextResponse.json({
      ok: true,
      savedLocally: true,
      crmSynced: crm.mode === "crm",
      mode: crm.mode,
      detail: crm.detail,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Lead submit failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
