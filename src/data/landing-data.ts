import {
    FiLayers,
    FiPieChart,
    FiRepeat,
    FiTrendingDown,
    FiClock,
    FiMail,
    FiFileText,
    FiShield,
} from "react-icons/fi";
import type { IconType } from "react-icons";

export interface FeatureItem {
    title: string;
    description: string;
    points: string[];
    icon: IconType;
    accent: "primary" | "secondary" | "success" | "warning";
}

export interface ComparisonPair {
    problemTitle: string;
    problemText: string;
    solutionTitle: string;
    solutionText: string;
}

export interface FlowStep {
    time: string;
    title: string;
    meta: string;
    tag: string;
    tone: "primary" | "secondary" | "success" | "warning";
}

export interface RolePermissionRow {
    module: string;
    owner: "Full" | "View" | "Own" | "None";
    partner: "Full" | "View" | "Own" | "None";
    worker: "Full" | "View" | "Own" | "None";
}

export interface FaqItem {
    question: string;
    answer: string;
}

export const NAV_LINKS = [
    { label: "Features", href: "#features" },
    { label: "Why ByteBahi", href: "#why-bytebahi" },
    { label: "Daily Flow", href: "#daily-flow" },
    { label: "Roles", href: "#roles" },
    { label: "FAQ", href: "#faq" },
];

export const HERO_HIGHLIGHTS = [
    { value: "3 Roles", label: "Owner, Partner & Worker" },
    { value: "IST", label: "Asia/Kolkata business days" },
    { value: "Paise", label: "Integer-exact calculations" },
    { value: "PDF + CSV", label: "Instant filtered exports" },
];

export const PROBLEM_SOLUTION_ITEMS: ComparisonPair[] = [
    {
        problemTitle: "Cash and UPI totals never match",
        problemText:
            "Service entries get scribbled in a register, expenses sit in chats, and closing the day turns into guesswork.",
        solutionTitle: "One ledger, one day-end truth",
        solutionText:
            "Every service entry, customer transaction, and shop expense updates the same IST dashboard in real time.",
    },
    {
        problemTitle: "Partner splits calculated by hand",
        problemText:
            "Changing a commission percentage later risks rewriting old numbers and triggering arguments at settlement time.",
        solutionTitle: "Server-side share snapshotting",
        solutionText:
            "ByteBahi computes shares on the server and snapshots service type and split % onto every historical entry.",
    },
    {
        problemTitle: "Staff see numbers they shouldn't",
        problemText:
            "Shared logins expose total shop revenue, other partners' earnings, and admin reports to everyone at the counter.",
        solutionTitle: "Strict 3-layer role isolation",
        solutionText:
            "Owners, partners, and workers each get isolated routes and API-enforced access scoped to their own shop and entries.",
    },
    {
        problemTitle: "Rounding drift on small amounts",
        problemText:
            "Floating-point math quietly introduces ₹0.01 discrepancies across hundreds of daily entries and summaries.",
        solutionTitle: "Integer-paise financial precision",
        solutionText:
            "All revenue, partner shares, owner shares, and expenses are stored in integer paise and formatted cleanly to INR.",
    },
];

export const FEATURES: FeatureItem[] = [
    {
        title: "Service Entry Collections",
        description:
            "Log daily customer services with payment mode split (Cash & UPI), form details, and instant share calculation.",
        points: [
            "Shared vs Non-Shared service rules",
            "Real-time Cash & UPI breakdown",
            "Paginated & filterable history",
        ],
        icon: FiLayers,
        accent: "primary",
    },
    {
        title: "Automated Revenue Sharing",
        description:
            "Single source of truth on the server ensures partner and owner splits are accurate and tamper-proof.",
        points: [
            "Worker entries go 100% to owner",
            "Shared services split by custom %",
            "Historical snapshots never rewrite",
        ],
        icon: FiPieChart,
        accent: "secondary",
    },
    {
        title: "Transactions & Charges",
        description:
            "Track customer deposits, withdrawals, transfers, and service charges separately from core service entries.",
        points: [
            "Dedicated transaction ledger",
            "Detailed transaction modal view",
            "Role-scoped visibility & filters",
        ],
        icon: FiRepeat,
        accent: "success",
    },
    {
        title: "Expense Management",
        description:
            "Capture daily shop expenses alongside collections so net cash and net UPI reflect what is actually left.",
        points: [
            "Owner, partner & worker expense logs",
            "Category & payment mode tracking",
            "Visual expense breakdown charts",
        ],
        icon: FiTrendingDown,
        accent: "warning",
    },
    {
        title: "Daily History & Summaries",
        description:
            "Review past business days with locked Asia/Kolkata (IST) boundaries so late-night entries stay on the right date.",
        points: [
            "Automated daily shop summaries",
            "Reconcile net revenue, cash & UPI",
            "Full day-by-day audit timeline",
        ],
        icon: FiClock,
        accent: "primary",
    },
    {
        title: "Automated Email Digests",
        description:
            "Keep owners and partners informed automatically with end-of-day summaries powered by scheduled cron jobs.",
        points: [
            "Owner daily shop summary email",
            "Partner daily earnings digest",
            "OTP-based forgot password emails",
        ],
        icon: FiMail,
        accent: "secondary",
    },
    {
        title: "PDF & CSV Reports",
        description:
            "Generate clean financial statements and export filtered records for accounting, review, or backup anytime.",
        points: [
            "Period-based PDF report generation",
            "Direct CSV stream downloads",
            "Partner performance analytics",
        ],
        icon: FiFileText,
        accent: "success",
    },
    {
        title: "Security & Access Control",
        description:
            "Protected with signed httpOnly JWT sessions, bcrypt hashing, Zod validation, and login rate limiting.",
        points: [
            "Enforced at proxy, layout & API",
            "Owner-controlled staff provisioning",
            "Brute-force rate limit protection",
        ],
        icon: FiShield,
        accent: "warning",
    },
];

export const DAILY_FLOW_STEPS: FlowStep[] = [
    {
        time: "09:30 AM",
        title: "Counter opens on IST business day",
        meta: "All entries, transactions, and expenses automatically align to Asia/Kolkata.",
        tag: "Day Start",
        tone: "primary",
    },
    {
        time: "11:15 AM",
        title: "Partner & worker log service entries",
        meta: "Server computes owner & partner shares and snapshots the service configuration.",
        tag: "Auto-Split",
        tone: "secondary",
    },
    {
        time: "03:40 PM",
        title: "Transactions & shop expenses recorded",
        meta: "Cash and UPI totals adjust immediately for accurate drawer visibility.",
        tag: "Live Ledger",
        tone: "warning",
    },
    {
        time: "09:00 PM",
        title: "Daily summary & email digests",
        meta: "Owner receives shop totals; partners get their daily earnings summary.",
        tag: "Reconciled",
        tone: "success",
    },
];

export const ROLE_MATRIX: RolePermissionRow[] = [
    { module: "Shop Dashboard & KPIs", owner: "Full", partner: "Own", worker: "Own" },
    { module: "Services & Split Rules", owner: "Full", partner: "None", worker: "None" },
    { module: "Users & Password Reset", owner: "Full", partner: "None", worker: "None" },
    { module: "Entry Collection", owner: "Full", partner: "Own", worker: "Own" },
    { module: "Transactions", owner: "Full", partner: "Own", worker: "Own" },
    { module: "Expenses", owner: "Full", partner: "Own", worker: "Own" },
    { module: "Daily History", owner: "Full", partner: "None", worker: "None" },
    { module: "Reports (PDF / CSV)", owner: "Full", partner: "None", worker: "None" },
    { module: "My Performance", owner: "Full", partner: "View", worker: "View" },
];

export const FAQ_ITEMS: FaqItem[] = [
    {
        question: "What is ByteBahi?",
        answer:
            "ByteBahi is a full-stack business finance and service management dashboard built for digital service centers, cyber cafes, and small shops. It unifies daily Cash & UPI collections, partner revenue sharing, transactions, expenses, and reporting.",
    },
    {
        question: "How does partner revenue sharing work?",
        answer:
            "Every service is configured as Shared (with a custom partner share %, default 50/50) or Non-Shared. Worker entries always go 100% to the owner. Calculations run on the server and snapshot the split rules onto each entry so past records never change.",
    },
    {
        question: "How do I register and add my team?",
        answer:
            "Click Register to create the Owner account and set up your shop. Once logged in, create Services and add Partner or Worker accounts from the Users module — staff cannot self-register.",
    },
    {
        question: "Which timezone is used for daily totals?",
        answer:
            "Timestamps are stored in UTC inside MongoDB, while all daily, monthly, and custom report boundaries are calculated in Asia/Kolkata (IST) so late-night collections match your actual Indian business day.",
    },
    {
        question: "Can I export my financial data?",
        answer:
            "Yes. Owners can download filtered CSV spreadsheets and generate formatted PDF reports across custom date ranges directly from the Reports page.",
    },
];