import { z } from "zod";

export const EXPENSE_CATEGORIES = [
  "Electricity",
  "Rent",
  "Tea/Food",
  "Stationery",
  "Internet",
  "Maintenance",
  "Transport",
  "Salary",
  "Other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type ExpensePaymentMethod = "cash" | "upi";

export const createExpenseSchema = z
  .object({
    category: z.enum(EXPENSE_CATEGORIES, { message: "Select an expense category" }),
    customCategory: z
      .string()
      .trim()
      .max(80, "Expense name must be 80 characters or fewer")
      .optional()
      .or(z.literal("")),
    amount: z.coerce
      .number({ message: "Enter a valid amount" })
      .positive("Amount must be greater than 0")
      .max(10000000, "Amount cannot exceed ₹1,00,00,000"),
    description: z
      .string()
      .trim()
      .max(300, "Description must be 300 characters or fewer")
      .optional()
      .or(z.literal("")),
    paymentMethod: z.enum(["cash", "upi"], { message: "Select a payment method" }),
  })
  .superRefine((data, ctx) => {
    if (data.category === "Other" && (!data.customCategory || data.customCategory.trim().length < 2)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["customCategory"],
        message: "Please enter the expense name for 'Other' (at least 2 characters)",
      });
    }
  });

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;

export const updateExpenseSchema = z
  .object({
    category: z.enum(EXPENSE_CATEGORIES, { message: "Select an expense category" }).optional(),
    customCategory: z
      .string()
      .trim()
      .max(80, "Expense name must be 80 characters or fewer")
      .optional()
      .or(z.literal("")),
    amount: z.coerce
      .number({ message: "Enter a valid amount" })
      .positive("Amount must be greater than 0")
      .max(10000000, "Amount cannot exceed ₹1,00,00,000")
      .optional(),
    description: z
      .string()
      .trim()
      .max(300, "Description must be 300 characters or fewer")
      .optional()
      .or(z.literal("")),
    paymentMethod: z.enum(["cash", "upi"], { message: "Select a payment method" }).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.category === "Other" && (!data.customCategory || data.customCategory.trim().length < 2)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["customCategory"],
        message: "Please enter the expense name for 'Other' (at least 2 characters)",
      });
    }
  });

export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;
