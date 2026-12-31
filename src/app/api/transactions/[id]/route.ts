import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Transaction from "@/models/Transaction";
import User from "@/models/User";
import {
  updateTransactionSchema,
  calculateTransactionChargePaise,
} from "@/lib/validations/transaction";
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
    assertValidObjectId(id, "transaction ID");
    await dbConnect();

    const transaction = await Transaction.findOne({ _id: id, shopId: session.shopId }).lean();
    if (!transaction) {
      throw new ApiError("Transaction not found.", 404);
    }

    assertSameShop(session, transaction.shopId.toString());

    if (
      session.role !== "owner" &&
      transaction.userId.toString() !== session.userId
    ) {
      throw new ApiError("Transaction not found.", 404);
    }

    return NextResponse.json({ transaction });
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
    assertValidObjectId(id, "transaction ID");
    await dbConnect();

    const user = await User.findById(session.userId)
      .select("shopId isActive role")
      .lean();
    if (!user || !user.isActive) {
      throw new ApiError("Your account is inactive or unavailable.", 403);
    }
    if (user.shopId.toString() !== session.shopId) {
      throw new ApiError("Invalid shop context.", 403);
    }

    const transaction = await Transaction.findOne({ _id: id, shopId: session.shopId });
    if (!transaction) {
      throw new ApiError("Transaction not found.", 404);
    }

    assertSameShop(session, transaction.shopId.toString());

    if (
      session.role !== "owner" &&
      transaction.userId.toString() !== session.userId
    ) {
      throw new ApiError("You do not have permission to update this transaction.", 403);
    }

    const body = await req.json();
    const parsed = updateTransactionSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(
        parsed.error.issues[0]?.message ?? "Invalid transaction update input.",
        422
      );
    }

    if (parsed.data.amount !== undefined) {
      const nextAmountPaise = rupeesToPaise(parsed.data.amount);
      if (!Number.isInteger(nextAmountPaise) || nextAmountPaise <= 0) {
        throw new ApiError("Transaction amount must be at least ₹0.01.", 422);
      }
      transaction.amount = nextAmountPaise;
    }

    if (parsed.data.chargeMethod !== undefined) {
      transaction.chargeMethod = parsed.data.chargeMethod;
    }

    if (transaction.transactionType === "paybingo") {
      if (parsed.data.paybingoTransactionId !== undefined) {
        const cleanId = parsed.data.paybingoTransactionId.trim();
        if (cleanId.length < 2) {
          throw new ApiError("PayBingo Transaction ID is required.", 422);
        }
        const duplicate = await Transaction.findOne({
          shopId: session.shopId,
          transactionType: "paybingo",
          paybingoTransactionId: cleanId,
          _id: { $ne: transaction._id },
        })
          .select("_id")
          .lean();
        if (duplicate) {
          throw new ApiError("A PayBingo transaction with this reference ID already exists.", 409);
        }
        transaction.paybingoTransactionId = cleanId;
      }
    }

    // Recalculate server-side charge based on current amount & transaction type.
    const serverCalculatedCharge = calculateTransactionChargePaise(
      transaction.transactionType,
      transaction.amount
    );
    transaction.calculatedCharge = serverCalculatedCharge;

    if (parsed.data.isChargeOverridden === false) {
      transaction.charge = serverCalculatedCharge;
      transaction.isChargeOverridden = false;
    } else if (
      parsed.data.isChargeOverridden === true &&
      parsed.data.charge !== undefined
    ) {
      const overridePaise = rupeesToPaise(parsed.data.charge);
      if (!Number.isInteger(overridePaise) || overridePaise < 0) {
        throw new ApiError("Service charge cannot be negative.", 422);
      }
      transaction.charge = overridePaise;
      transaction.isChargeOverridden = overridePaise !== serverCalculatedCharge;
    } else if (parsed.data.charge !== undefined && transaction.isChargeOverridden) {
      const overridePaise = rupeesToPaise(parsed.data.charge);
      if (!Number.isInteger(overridePaise) || overridePaise < 0) {
        throw new ApiError("Service charge cannot be negative.", 422);
      }
      transaction.charge = overridePaise;
      transaction.isChargeOverridden = overridePaise !== serverCalculatedCharge;
    } else if (!transaction.isChargeOverridden || parsed.data.amount !== undefined) {
      // If amount changed without an explicit override, refresh the applied charge.
      transaction.charge = serverCalculatedCharge;
      transaction.isChargeOverridden = false;
    }

    await transaction.save();

    return NextResponse.json({ transaction });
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
    assertValidObjectId(id, "transaction ID");
    await dbConnect();

    const transaction = await Transaction.findOne({ _id: id, shopId: session.shopId });
    if (!transaction) {
      throw new ApiError("Transaction not found.", 404);
    }

    assertSameShop(session, transaction.shopId.toString());

    if (
      session.role !== "owner" &&
      transaction.userId.toString() !== session.userId
    ) {
      throw new ApiError("You do not have permission to delete this transaction.", 403);
    }

    await transaction.deleteOne();

    return NextResponse.json({ success: true });
  } catch (err) {
    return handleApiError(err);
  }
}
