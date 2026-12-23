"use client";

import { useState } from "react";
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
  CardDescription,
} from "@/components/ui/card";

export function RegisterForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterOwnerInput>({
    resolver: zodResolver(registerOwnerSchema),
  });

  async function onSubmit(data: RegisterOwnerInput) {
    setSubmitting(true);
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
      toast.success("Shop created! Welcome aboard.");
      router.push("/owner/dashboard");
      router.refresh();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="p-2">
      <CardHeader className="space-y-1.5">
        <CardTitle className="font-headline text-2xl font-semibold text-on-surface">
          Register your shop
        </CardTitle>
        <CardDescription>
          Only the first owner can register. Partners &amp; workers are added
          later from the Team panel.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
              placeholder="Kumar Digital Seva Kendra"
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
            <span>Create shop &amp; sign in</span>
            {!submitting && <FiArrowRight className="h-4 w-4" />}
          </Button>
        </form>

        <div className="border-t border-outline/30 pt-4 text-center text-sm text-muted-text">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-secondary hover:underline"
          >
            Sign in
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
