export interface LoaderMessageConfig {
    message: string;
    subtitle?: string;
}

export const LOADER_MESSAGES = {
    // Default fallback
    default: {
        message: "Fetching your ledger data",
        subtitle: "Smart Business Ledger",
    },

    // Owner pages
    ownerDashboard: {
        message: "Loading owner dashboard",
        subtitle: "Revenue & Cashflow Overview",
    },
    ownerDailyHistory: {
        message: "Loading daily summary history",
        subtitle: "Daily Closing Records",
    },
    ownerEntries: {
        message: "Loading service entries",
        subtitle: "Cash & UPI Ledger",
    },
    ownerExpenses: {
        message: "Loading shop expenses",
        subtitle: "Expense Breakdown & Charts",
    },
    ownerReports: {
        message: "Generating financial reports",
        subtitle: "Profit, Loss & Settlements",
    },
    ownerServices: {
        message: "Loading service catalog",
        subtitle: "Rates & Commission Rules",
    },
    ownerTransactions: {
        message: "Loading transactions",
        subtitle: "Payments & Charges",
    },
    ownerUsers: {
        message: "Loading team members",
        subtitle: "Partners & Workers",
    },
    ownerUserDetails: {
        message: "Loading user profile",
        subtitle: "Summary & Earnings",
    },
    ownerUserEntries: {
        message: "Loading user entries",
    },
    ownerUserTransactions: {
        message: "Loading user transactions",
    },
    ownerUserExpenses: {
        message: "Loading user expenses",
    },

    // Partner pages
    partnerDashboard: {
        message: "Loading partner dashboard",
        subtitle: "Your Shares & Activity",
    },
    partnerRecentExpenses: {
        message: "Loading recent expenses",
    },
    partnerEntries: {
        message: "Loading partner entries",
        subtitle: "Service Collections",
    },
    partnerExpenses: {
        message: "Loading partner expenses",
        subtitle: "Expense Log",
    },
    partnerTransactions: {
        message: "Loading partner transactions",
        subtitle: "Settlement Records",
    },

    // Worker pages
    workerDashboard: {
        message: "Loading worker dashboard",
        subtitle: "Today's Tasks & Totals",
    },
    workerEntries: {
        message: "Loading worker entries",
        subtitle: "Daily Entries",
    },
    workerExpenses: {
        message: "Loading worker expenses",
        subtitle: "Recorded Expenses",
    },
    workerTransactions: {
        message: "Loading worker transactions",
        subtitle: "Transaction Log",
    },

    // Shared components
    entryListTable: {
        message: "Loading entries",
    },
    expenseListTable: {
        message: "Loading expenses",
    },
    transactionListTable: {
        message: "Loading transactions",
    },
    myPerformance: {
        message: "Loading performance analytics",
        subtitle: "Earnings & Breakdown",
    },
    entryServices: {
        message: "Loading services",
    },
} as const satisfies Record<string, LoaderMessageConfig>;

export type LoaderMessageKey = keyof typeof LOADER_MESSAGES;