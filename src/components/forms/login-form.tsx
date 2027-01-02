"use client";

import { useRef, useState, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  FiUser,
  FiLock,
  FiLoader,
  FiEye,
  FiEyeOff,
  FiArrowRight,
} from "react-icons/fi";
import { loginSchema, type LoginInput } from "@/lib/validations/auth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { BrandName } from "@/components/shared/brand-name";

export function LoginForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const lockRef = useRef(false); // blocks a very fast double click

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  function blockWhileSubmitting(e: MouseEvent) {
    if (lockRef.current) e.preventDefault();
  }

  async function onSubmit(data: LoginInput) {
    if (lockRef.current) return;
    lockRef.current = true;
    setSubmitting(true);
    let success = false;

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const json = await res.json();

      if (!res.ok) {
        toast.error(json.error ?? "Login failed.");
        return;
      }

      success = true;
      toast.success(`Welcome back, ${json.user.name}!`);
      router.push(`/${json.user.role}/dashboard`);
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      // stay locked after success, unlock only on failure
      if (!success) {
        lockRef.current = false;
        setSubmitting(false);
      }
    }
  }

  return (
    <Card className="p-2">
      <CardHeader className="space-y-1.5">
        <CardTitle className="font-headline text-2xl font-semibold text-on-surface">
          Sign in to <BrandName />
        </CardTitle>
        <CardDescription>
          Access your role-specific dashboard and daily records.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        <form onSubmit={handleSubmit(onSubmit)}>
          <fieldset disabled={submitting} className="min-w-0 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="identifier">Mobile Number or Username</Label>
              <div className="relative">
                <FiUser className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
                <Input
                  id="identifier"
                  placeholder="e.g. 9876543210 or rahul_s"
                  className="pl-9"
                  autoComplete="username"
                  {...register("identifier")}
                />
              </div>
              {errors.identifier && (
                <p className="text-xs text-danger">{errors.identifier.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <Link
                  href="/forgot-password"
                  onClick={blockWhileSubmitting}
                  aria-disabled={submitting}
                  className="font-label text-xs text-secondary hover:underline aria-disabled:pointer-events-none aria-disabled:opacity-50"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <FiLock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  className="pl-9 pr-10"
                  autoComplete="current-password"
                  {...register("password")}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-text transition-colors hover:text-on-surface disabled:pointer-events-none disabled:opacity-50"
                >
                  {showPassword ? (
                    <FiEyeOff className="h-4 w-4" />
                  ) : (
                    <FiEye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-danger">{errors.password.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? (
                <FiLoader className="h-4 w-4 animate-spin" />
              ) : null}
              <span>{submitting ? "Signing In..." : "Sign In"}</span>
              {!submitting && <FiArrowRight className="h-4 w-4" />}
            </Button>
          </fieldset>
        </form>

        <div className="border-t border-outline/30 pt-4 text-center text-sm text-muted-text">
          Setting up a new shop?{" "}
          <Link
            href="/register"
            onClick={blockWhileSubmitting}
            aria-disabled={submitting}
            className="font-medium text-secondary hover:underline aria-disabled:pointer-events-none aria-disabled:opacity-50"
          >
            Register Owner Account
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}