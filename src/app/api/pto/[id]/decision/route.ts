import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guard";
import * as timeOffRequestRepository from "@/lib/repositories/timeOffRequestRepository";

const bodySchema = z.object({
  decision: z.enum(["approved", "denied"]),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  try {
    const updated = await timeOffRequestRepository.decide(
      id,
      parsed.data.decision,
      session.employeeId
    );

    // TODO(milestone 5): notify the requesting employee via web push.

    return NextResponse.json({ request: updated });
  } catch (err) {
    if (err instanceof timeOffRequestRepository.RequestNotFoundError) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }
    if (err instanceof timeOffRequestRepository.RequestAlreadyDecidedError) {
      return NextResponse.json({ error: "Request already decided" }, { status: 409 });
    }
    throw err;
  }
}
