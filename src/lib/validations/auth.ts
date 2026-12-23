import { z } from "zod";

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Enter your mobile number or username")
    .max(50),
  password: z.string().min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const registerOwnerSchema = z.object({
  name: z.string().trim().min(2, "Full name is required"),
  email: z.string().trim().email("Enter a valid email"),
  shopName: z.string().trim().min(2, "Shop name is required"),
  mobile: z.string().trim().min(10, "Enter a valid mobile number").max(10),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export type RegisterOwnerInput = z.infer<typeof registerOwnerSchema>;
