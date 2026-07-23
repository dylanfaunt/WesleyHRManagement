import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/guard";
import * as calendarExceptionRepository from "@/lib/repositories/calendarExceptionRepository";

export async function GET() {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const exceptions = await calendarExceptionRepository.findAll();
  return NextResponse.json({ exceptions });
}

const createSchema = z
  .object({
    label: z.string().trim().min(1),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  })
  .refine((body) => body.end_date >= body.start_date, {
    message: "end_date must be on or after start_date",
    path: ["end_date"],
  });

export async function POST(request: NextRequest) {
  const session = await requireAdmin();
  if (!session.ok) return session.response;

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const exception = await calendarExceptionRepository.create(parsed.data);
  return NextResponse.json({ exception }, { status: 201 });
}
