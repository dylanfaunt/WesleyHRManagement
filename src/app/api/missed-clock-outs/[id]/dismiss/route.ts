import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import * as missedClockOutRepository from "@/lib/repositories/missedClockOutRepository";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const { id } = await params;
  const flag = await missedClockOutRepository.dismiss(id, session.employeeId);

  return NextResponse.json({ flag });
}
