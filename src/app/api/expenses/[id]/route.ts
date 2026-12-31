import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Expense from "@/models/Expense";
import { updateExpenseSchema } from "@/lib/validations/expense";
import { rupeesToPaise } from "@/lib/utils";
import {
  requireSession,
  handleApiError,
  ApiError,
  assertSameShop,
  assertValidObjectId,
} from "@/lib/permissions";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession();
    const { id } = await params;
    assertValidObjectId(id, "expense ID");
    await dbConnect();

    const expense = await Expense.findOne({ _id: id, shopId: session.shopId }).lean();
    if (!expense) {
      throw new ApiError("Expense not found.", 404);
    }

    assertSameShop(session, expense.shopId.toString());

    if (
      session.role !== "owner" &&
      expense.userId.toString() !== session.userId
    ) {
      throw new ApiError("Expense not found.", 404);
    }

    return NextResponse.json({ expense });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(["owner"]);
    const { id } = await params;
    assertValidObjectId(id, "expense ID");
    await dbConnect();

    const expense = await Expense.findOne({ _id: id, shopId: session.shopId });
    if (!expense) {
      throw new ApiError("Expense not found.", 404);
    }

    assertSameShop(session, expense.shopId.toString());

    const body = await req.json();
    const parsed = updateExpenseSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(parsed.error.issues[0]?.message ?? "Invalid expense update input.", 422);
    }

    if (parsed.data.category !== undefined) {
      expense.category = parsed.data.category;
      expense.title =
        parsed.data.category === "Other"
          ? (parsed.data.customCategory ?? expense.title).trim()
          : parsed.data.category;
    } else if (expense.category === "Other" && parsed.data.customCategory !== undefined) {
      const nextTitle = parsed.data.customCategory.trim();
      if (nextTitle.length < 2) {
        throw new ApiError("Please enter the expense name for 'Other' (at least 2 characters).", 422);
      }
      expense.title = nextTitle;
    }

    if (parsed.data.amount !== undefined) {
      const nextAmountPaise = rupeesToPaise(parsed.data.amount);
      if (!Number.isInteger(nextAmountPaise) || nextAmountPaise <= 0) {
        throw new ApiError("Expense amount must be at least ₹0.01.", 422);
      }
      expense.amount = nextAmountPaise;
    }

    if (parsed.data.description !== undefined) {
      expense.description = parsed.data.description.trim() || undefined;
    }

    if (parsed.data.paymentMethod !== undefined) {
      expense.paymentMethod = parsed.data.paymentMethod;
    }

    await expense.save();

    return NextResponse.json({ expense });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession(["owner"]);
    const { id } = await params;
    assertValidObjectId(id, "expense ID");
    await dbConnect();

    const expense = await Expense.findById(id);
    if (!expense) {
      throw new ApiError("Expense not found.", 404);
    }

    assertSameShop(session, expense.shopId.toString());

    await expense.deleteOne();

    return NextResponse.json({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
