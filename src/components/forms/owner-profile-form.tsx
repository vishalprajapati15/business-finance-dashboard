"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { FiLoader, FiSave } from "react-icons/fi";
import {
    updateOwnerProfileSchema,
    type UpdateOwnerProfileInput,
} from "@/lib/validations/user";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

interface OwnerProfileFormProps {
    initialValues: UpdateOwnerProfileInput;
}

export function OwnerProfileForm({ initialValues }: OwnerProfileFormProps) {
    const [submitting, setSubmitting] = useState(false);
    const router = useRouter();

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isDirty },
    } = useForm<UpdateOwnerProfileInput>({
        resolver: zodResolver(updateOwnerProfileSchema),
        defaultValues: initialValues,
    });

    async function onSubmit(data: UpdateOwnerProfileInput) {
        setSubmitting(true);
        try {
            const res = await fetch("/api/dashboard/owner/profile", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            });

            const json = await res.json();

            if (!res.ok) {
                toast.error(json.error ?? "Failed to update profile.");
                return;
            }

            reset(json.profile);
            toast.success("Profile updated successfully.");
            router.refresh();
        } catch {
            toast.error("Something went wrong. Please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <Card className="max-w-2xl border-outline/40 bg-surface/70 backdrop-blur-xl">
            <CardHeader>
                <CardTitle className="font-title text-lg text-on-surface">
                    Owner Profile
                </CardTitle>
                <CardDescription className="text-muted-text">
                    Update your personal and shop details. Note: your mobile number is also used to log in.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="name">Full Name</Label>
                        <Input id="name" placeholder="Enter your full name" {...register("name")} />
                        {errors.name && (
                            <p className="text-xs text-danger">{errors.name.message}</p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="shopName">Shop Name</Label>
                        <Input id="shopName" placeholder="Enter your shop name" {...register("shopName")} />
                        {errors.shopName && (
                            <p className="text-xs text-danger">{errors.shopName.message}</p>
                        )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="owner@example.com"
                                {...register("email")}
                            />
                            {errors.email && (
                                <p className="text-xs text-danger">{errors.email.message}</p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="mobile">Mobile Number</Label>
                            <Input
                                id="mobile"
                                type="tel"
                                maxLength={10}
                                placeholder="10-digit mobile number"
                                {...register("mobile")}
                            />
                            {errors.mobile && (
                                <p className="text-xs text-danger">{errors.mobile.message}</p>
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="address">Address</Label>
                        <Textarea
                            id="address"
                            rows={3}
                            placeholder="Enter shop or owner address"
                            {...register("address")}
                        />
                        {errors.address && (
                            <p className="text-xs text-danger">{errors.address.message}</p>
                        )}
                    </div>

                    <div className="pt-2">
                        <Button type="submit" disabled={submitting || !isDirty} className="gap-2">
                            {submitting ? (
                                <FiLoader className="h-4 w-4 animate-spin" />
                            ) : (
                                <FiSave className="h-4 w-4" />
                            )}
                            Save Changes
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}