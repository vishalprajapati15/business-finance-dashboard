import Link from "next/link";
import Image from "next/image";
import { NAV_LINKS } from "@/data/landing-data";
import { BrandName } from "@/components/shared/brand-name";

export function LandingFooter() {
    return (
        <footer className="border-t border-outline/40 bg-surface/40">
            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
                    <div className="max-w-sm space-y-3">
                        <div className="flex items-center gap-2.5">
                            <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-lg">
                                <Image
                                    src="/logo_full.png"
                                    alt="ByteBahi logo"
                                    width={32}
                                    height={32}
                                    className="h-full w-full scale-125 object-cover"
                                />
                            </div>
                            <span className="font-title text-base font-bold text-on-surface">
                                <BrandName />
                            </span>
                        </div>
                        <p className="font-body text-sm leading-relaxed text-muted-text">
                            Smart digital ledger for daily Cash &amp; UPI collections,
                            automated partner revenue shares, transactions, and shop expenses.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-8 sm:gap-12">
                        <div>
                            <p className="font-label text-xs font-semibold uppercase tracking-wider text-on-surface">
                                Sections
                            </p>
                            <ul className="mt-3 space-y-2 text-sm text-muted-text">
                                {NAV_LINKS.map((item) => (
                                    <li key={item.href}>
                                        <a
                                            href={item.href}
                                            className="transition-colors hover:text-on-surface"
                                        >
                                            {item.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div>
                            <p className="font-label text-xs font-semibold uppercase tracking-wider text-on-surface">
                                Account
                            </p>
                            <ul className="mt-3 space-y-2 text-sm text-muted-text">
                                <li>
                                    <Link
                                        href="/login"
                                        className="transition-colors hover:text-on-surface"
                                    >
                                        Login
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href="/register"
                                        className="transition-colors hover:text-on-surface"
                                    >
                                        Register
                                    </Link>
                                </li>
                                <li>
                                    <Link
                                        href="/forgot-password"
                                        className="transition-colors hover:text-on-surface"
                                    >
                                        Forgot password
                                    </Link>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>

                <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-outline/30 pt-6 text-xs text-muted-text sm:flex-row">
                    <span>© {new Date().getFullYear()} ByteBahi. All rights reserved.</span>
                    <span>Built for Indian businesses · Asia/Kolkata (IST)</span>
                </div>
            </div>
        </footer>
    );
}