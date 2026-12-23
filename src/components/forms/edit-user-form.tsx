"use client";

import { useState } from "react";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { FiLoader } from "react-icons/fi";

import {
  updateUserSchema,
  type UpdateUserInput,
} from "@/lib/validations/user";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

import type { UserRow } from "@/types";

export function EditUserForm({
  user,
  onSuccess,
}: {
  user: UserRow;
  onSuccess: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<UpdateUserInput>({
    resolver: zodResolver(updateUserSchema),

    defaultValues: {
      name: user.name,
      username: user.username ?? "",
      email: user.email,
      address: user.address ?? "",
      role: user.role as "partner" | "worker",
    },
  });

  async function onSubmit(data: UpdateUserInput) {
    setSubmitting(true);

    try {
      const res = await fetch(`/api/users/${user._id}`, {
        method: "PATCH",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(data),
      });

      const json = await res.json();

      if (!res.ok) {
        toast.error(json.error ?? "Something went wrong.");
        return;
      }

      toast.success("User updated.");

      onSuccess();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-4"
    >
      <div className="space-y-2">
        <Label htmlFor="name">
          Full name
        </Label>

        <Input
          id="name"
          {...register("name")}
        />

        {errors.name && (
          <p className="text-xs text-danger">
            {errors.name.message}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="username">
          Username
        </Label>

        <Input
          id="username"
          {...register("username")}
        />

        {errors.username && (
          <p className="text-xs text-danger">
            {errors.username.message}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="email">
          Email
        </Label>

        <Input
          id="email"
          type="email"
          {...register("email")}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="address">
          Address
        </Label>

        <Input
          id="address"
          {...register("address")}
        />
      </div>

      <div className="space-y-2">
        <Label>
          Role
        </Label>

        <Controller
          control={control}
          name="role"
          render={({ field }) => (
            <Select
              value={field.value}
              onValueChange={field.onChange}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="partner">
                  Partner
                </SelectItem>

                <SelectItem value="worker">
                  Worker
                </SelectItem>
              </SelectContent>
            </Select>
          )}
        />
      </div>

      <Button
        type="submit"
        className="w-full"
        disabled={submitting}
      >
        {submitting && (
          <FiLoader className="h-4 w-4 animate-spin" />
        )}

        Save changes
      </Button>
    </form>
  );
}