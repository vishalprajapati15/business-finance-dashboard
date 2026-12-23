import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { getTodayDateStrIST } from "@/lib/date-utils";
import {
  assertValidDateKey,
  generateDailySummariesForAllShops,
} from "@/lib/daily-shop-summary";

export const dynamic = "force-dynamic";

function isAuthorizedCronRequest(req: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    console.error("Missing CRON_SECRET environment variable.");
    return false;
  }

  const authHeader = req.headers.get("authorization") ?? "";
  const expected = `Bearer ${cronSecret}`;

  const providedBuf = Buffer.from(authHeader);
  const expectedBuf = Buffer.from(expected);
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

async function handleCron(req: NextRequest) {
  if (!isAuthorizedCronRequest(req)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const dateParam = req.nextUrl.searchParams.get("date");
  const dateKey = dateParam && dateParam.trim() ? dateParam.trim() : getTodayDateStrIST();
  const source = dateParam ? "manual" : "cron";

  try {
    assertValidDateKey(dateKey);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid date." },
      { status: 400 }
    );
  }

  try {
    await dbConnect();
    const result = await generateDailySummariesForAllShops(dateKey, source);

    return NextResponse.json(
      {
        ok: result.failed.length === 0,
        ...result,
      },
      { status: result.failed.length === 0 ? 200 : 207 }
    );
  } catch (err) {
    console.error("Daily shop summary cron failed:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}
