"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import {
    FiArrowLeft,
    FiEye,
    FiEyeOff,
    FiKey,
    FiLoader,
    FiLock,
    FiMail,
    FiPhone,
} from "react-icons/fi";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

type Step = "request" | "verify" | "reset";

export function ForgotPasswordForm() {
    const router = useRouter();
    const [step, setStep] = useState<Step>("request");
    const [submitting, setSubmitting] = useState(false);

    const [mobile, setMobile] = useState("");
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [secondsLeft, setSecondsLeft] = useState(0);

    useEffect(() => {
        if (step !== "verify" || secondsLeft <= 0) return;
        const timer = setInterval(() => {
            setSecondsLeft((prev) => Math.max(0, prev - 1));
        }, 1000);
        return () => clearInterval(timer);
    }, [step, secondsLeft]);

    function formatTimer(totalSeconds: number) {
        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;
        return `${mins}:${secs.toString().padStart(2, "0")}`;
    }

    async function handleSendOtp(e: React.FormEvent) {
        e.preventDefault();
        setSubmitting(true);
        try {
            const res = await fetch("/api/auth/forgot-password/send-otp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ mobile, email }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.error ?? "Could not send OTP.");
                return;
            }
            toast.success(json.message ?? "OTP sent to your email.");
            setOtp("");
            setSecondsLeft(json.expiresInSeconds ?? 300);
            setStep("verify");
        } catch {
            toast.error("Something went wrong. Please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    async function handleVerifyOtp(e: React.FormEvent) {
        e.preventDefault();
        setSubmitting(true);
        try {
            const res = await fetch("/api/auth/forgot-password/verify-otp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ mobile, email, otp }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.error ?? "OTP verification failed.");
                return;
            }
            toast.success(json.message ?? "OTP verified.");
            setStep("reset");
        } catch {
            toast.error("Something went wrong. Please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    async function handleResetPassword(e: React.FormEvent) {
        e.preventDefault();
        if (password !== confirmPassword) {
            toast.error("Passwords do not match.");
            return;
        }
        setSubmitting(true);
        try {
            const res = await fetch("/api/auth/forgot-password/reset", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ password, confirmPassword }),
            });
            const json = await res.json();
            if (!res.ok) {
                toast.error(json.error ?? "Could not reset password.");
                return;
            }
            toast.success(json.message ?? "Password reset successfully.");
            router.push("/login");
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
                    {step === "request" && "Owner Password Reset"}
                    {step === "verify" && "Verify OTP"}
                    {step === "reset" && "Set New Password"}
                </CardTitle>
                <CardDescription>
                    {step === "request" &&
                        "Enter your registered owner mobile number and email ID to receive a 6-digit OTP."}
                    {step === "verify" &&
                        "Enter the 6-digit OTP sent to your email. It expires in 5 minutes."}
                    {step === "reset" &&
                        "Choose a strong new password for your owner account."}
                </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5">
                {step === "request" && (
                    <form onSubmit={handleSendOtp} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="mobile">Owner Mobile Number</Label>
                            <div className="relative">
                                <FiPhone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
                                <Input
                                    id="mobile"
                                    type="tel"
                                    inputMode="numeric"
                                    maxLength={10}
                                    placeholder="e.g. 9876543210"
                                    className="pl-9"
                                    value={mobile}
                                    onChange={(e) =>
                                        setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))
                                    }
                                    required
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="email">Registered Email ID</Label>
                            <div className="relative">
                                <FiMail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="owner@example.com"
                                    className="pl-9"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <Button type="submit" className="w-full" disabled={submitting}>
                            {submitting && <FiLoader className="h-4 w-4 animate-spin" />}
                            Send OTP
                        </Button>
                    </form>
                )}

                {step === "verify" && (
                    <form onSubmit={handleVerifyOtp} className="space-y-4">
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="otp">6-Digit OTP</Label>
                                <span className="text-xs text-muted-text">
                                    {secondsLeft > 0
                                        ? `Expires in ${formatTimer(secondsLeft)}`
                                        : "OTP expired"}
                                </span>
                            </div>
                            <div className="relative">
                                <FiKey className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
                                <Input
                                    id="otp"
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={6}
                                    placeholder="123456"
                                    className="pl-9 tracking-widest"
                                    value={otp}
                                    onChange={(e) =>
                                        setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                                    }
                                    required
                                />
                            </div>
                        </div>

                        <Button
                            type="submit"
                            className="w-full"
                            disabled={submitting || otp.length !== 6}
                        >
                            {submitting && <FiLoader className="h-4 w-4 animate-spin" />}
                            Verify OTP
                        </Button>

                        <div className="flex items-center justify-between text-xs">
                            <button
                                type="button"
                                className="text-muted-text hover:underline"
                                onClick={() => setStep("request")}
                            >
                                Change mobile / email
                            </button>
                            <button
                                type="button"
                                disabled={submitting}
                                className="font-medium text-secondary hover:underline"
                                onClick={handleSendOtp}
                            >
                                Resend OTP
                            </button>
                        </div>
                    </form>
                )}

                {step === "reset" && (
                    <form onSubmit={handleResetPassword} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="new-password">New Password</Label>
                            <div className="relative">
                                <FiLock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
                                <Input
                                    id="new-password"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Minimum 6 characters"
                                    className="pl-9 pr-10"
                                    minLength={6}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                                <button
                                    type="button"
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-text hover:text-on-surface"
                                >
                                    {showPassword ? (
                                        <FiEyeOff className="h-4 w-4" />
                                    ) : (
                                        <FiEye className="h-4 w-4" />
                                    )}
                                </button>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="confirm-password">Confirm New Password</Label>
                            <div className="relative">
                                <FiLock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
                                <Input
                                    id="confirm-password"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Re-enter new password"
                                    className="pl-9"
                                    minLength={6}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <Button type="submit" className="w-full" disabled={submitting}>
                            {submitting && <FiLoader className="h-4 w-4 animate-spin" />}
                            Reset Password
                        </Button>
                    </form>
                )}

                <div className="border-t border-outline/30 pt-4 text-center text-sm text-muted-text">
                    <Link
                        href="/login"
                        className="inline-flex items-center gap-1.5 font-medium text-secondary hover:underline"
                    >
                        <FiArrowLeft className="h-4 w-4" />
                        Back to Sign In
                    </Link>
                </div>
            </CardContent>
        </Card>
    );
}