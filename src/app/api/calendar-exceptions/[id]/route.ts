import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import * as calendarExceptionRepository from "@/lib/repositories/calendarExceptionRepository";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const { id } = await params;
  await calendarExceptionRepository.remove(id);

  return new NextResponse(null, { status: 204 });
}
