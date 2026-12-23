import { z } from "zod";

export const createEntrySchema = z.object({
  serviceId: z.string().min(1, "Select a service"),
  formName: z.string().trim().optional().or(z.literal("")),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  paymentMethod: z.enum(["cash", "upi"], { message: "Select a payment method" }),
});
export type CreateEntryInput = z.infer<typeof createEntrySchema>;

export const updateEntrySchema = z
  .object({
    serviceId: z.string().min(1, "Select a service").optional(),
    formName: z.string().trim().max(200, "Form name must be 200 characters or fewer").optional().or(z.literal("")),
    amount: z.coerce.number().positive("Amount must be greater than 0").optional(),
    paymentMethod: z.enum(["cash", "upi"], { message: "Select a payment method" }).optional(),
  })
  .refine(
    (d) =>
      d.serviceId !== undefined ||
      d.formName !== undefined ||
      d.amount !== undefined ||
      d.paymentMethod !== undefined,
    { message: "Provide at least one field to update." }
  );
export type UpdateEntryInput = z.infer<typeof updateEntrySchema>;
