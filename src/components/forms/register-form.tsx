"use client";

import { useRef, useState, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { FiLoader, FiArrowRight } from "react-icons/fi";
import {
  registerOwnerSchema,
  type RegisterOwnerInput,
} from "@/lib/validations/auth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function RegisterForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const lockRef = useRef(false); // blocks a very fast double click

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterOwnerInput>({
    resolver: zodResolver(registerOwnerSchema),
  });

  function blockWhileSubmitting(e: MouseEvent) {
    if (lockRef.current) e.preventDefault();
  }

  async function onSubmit(data: RegisterOwnerInput) {
    if (lockRef.current) return;
    lockRef.current = true;
    setSubmitting(true);
    let success = false;

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const json = await res.json();

      if (!res.ok) {
        toast.error(json.error ?? "Registration failed.");
        return;
      }

      success = true;
      toast.success("Shop created! Welcome aboard.");
      router.push("/owner/dashboard");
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
          Register your shop
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-5">
        <form onSubmit={handleSubmit(onSubmit)}>
          <fieldset disabled={submitting} className="min-w-0 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" placeholder="Ravi Kumar" {...register("name")} />
              {errors.name && (
                <p className="text-xs text-danger">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="shopName">Shop name</Label>
              <Input
                id="shopName"
                placeholder="e.g. Sharma Enterprises"
                {...register("shopName")}
              />
              {errors.shopName && (
                <p className="text-xs text-danger">{errors.shopName.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="mobile">Mobile number</Label>
                <Input
                  id="mobile"
                  placeholder="9876543210"
                  {...register("mobile")}
                />
                {errors.mobile && (
                  <p className="text-xs text-danger">{errors.mobile.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@shop.com"
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-xs text-danger">{errors.email.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                {...register("password")}
              />
              {errors.password && (
                <p className="text-xs text-danger">{errors.password.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting && <FiLoader className="h-4 w-4 animate-spin" />}
              <span>
                {submitting ? "Creating shop..." : "Create shop & sign in"}
              </span>
              {!submitting && <FiArrowRight className="h-4 w-4" />}
            </Button>
          </fieldset>
        </form>

        <div className="border-t border-outline/30 pt-4 text-center text-sm text-muted-text">
          Already have an account?{" "}
          <Link
            href="/login"
            onClick={blockWhileSubmitting}
            aria-disabled={submitting}
            className="font-medium text-secondary hover:underline aria-disabled:pointer-events-none aria-disabled:opacity-50"
          >
            Sign in
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}