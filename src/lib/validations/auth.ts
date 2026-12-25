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

export const ownerForgotSendOtpSchema = z.object({
  mobile: z.string().trim().regex(/^\d{10}$/, "Enter a valid 10-digit mobile number"),
  email: z.string().trim().email("Enter a valid email address"),
});

export type OwnerForgotSendOtpInput = z.infer<typeof ownerForgotSendOtpSchema>;

export const ownerVerifyOtpSchema = z.object({
  mobile: z.string().trim().regex(/^\d{10}$/, "Enter a valid 10-digit mobile number"),
  email: z.string().trim().email("Enter a valid email address"),
  otp: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit OTP"),
});

export type OwnerVerifyOtpInput = z.infer<typeof ownerVerifyOtpSchema>;

export const ownerResetPasswordSchema = z
  .object({
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string().min(6, "Confirm your new password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type OwnerResetPasswordInput = z.infer<typeof ownerResetPasswordSchema>;