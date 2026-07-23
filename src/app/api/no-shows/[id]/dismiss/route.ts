import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guard";
import * as noShowRepository from "@/lib/repositories/noShowRepository";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const { id } = await params;
  const flag = await noShowRepository.dismiss(id, session.employeeId);

  return NextResponse.json({ flag });
}
