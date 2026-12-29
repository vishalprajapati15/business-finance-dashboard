"use client";

import { Badge } from "@/components/ui/badge";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { paiseToRupeesDisplay as rs } from "@/lib/utils";
import { formatTimeIST } from "@/lib/date-utils";

export interface ReportRecord {
    reportId: string;
    type: "DS" | "PE";
    userName: string;
    shopName: string;
    generatedAt: string;
    emailedTo: string;
    emailStatus: "sent" | "failed";
    emailError?: string;
    totalRevenue?: number;
    totalMyShare?: number;
    sharedEntries?: {
        formName: string;
        serviceName: string;
        ownerShare: number;
        partnerShare: number;
        amount: number;
    }[];
}

export interface DailySummaryItem {
    _id: string;
    dateKey: string;
    totalAmount: number;
    totalCash: number;
    totalUpi: number;
    netAmount: number;
    netCash: number;
    netUpi: number;
    totalExpense: number;
    cashExpense: number;
    upiExpense: number;
    totalCashToUpiAmount: number;
    totalPaybingoAmount: number;
    totalTransactionCharge: number;
    totalTransactionChargeCash: number;
    totalTransactionChargeUpi: number;
    snapshotAt: string;
    source: "cron" | "manual";
    reports: ReportRecord[];
}

export function EmailStatusBadge({ status }: { status: ReportRecord["emailStatus"] }) {
    const sent = status === "sent";
    return (
        <Badge
            variant="outline"
            className={`text-[10px] ${sent ? "border-emerald-500 text-emerald-600" : "border-destructive text-destructive"}`}
        >
            {sent ? "Email sent" : "Email failed"}
        </Badge>
    );
}

function Row({ label, value }: { label: string; value: string }) {
    return (
        <div className="flex items-start justify-between gap-4 border-b py-1.5 text-sm">
            <span className="text-muted-foreground">{label}</span>
            <span className="break-all text-right font-medium tabular-nums">{value}</span>
        </div>
    );
}

export function ReportDetailsModal({
    item,
    onClose,
}: {
    item: DailySummaryItem | null;
    onClose: () => void;
}) {
    return (
        <Dialog open={item !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-2xl">
                {item && (
                    <>
                        <DialogHeader>
                            <DialogTitle>Report details, {item.dateKey.split("-").reverse().join("/")}</DialogTitle>
                            <DialogDescription>
                                Captured at {formatTimeIST(item.snapshotAt)} ({item.source})
                            </DialogDescription>
                        </DialogHeader>

                        <div className="grid gap-x-6 sm:grid-cols-2">
                            <Row label="Total amount" value={rs(item.totalAmount)} />
                            <Row label="Net amount" value={rs(item.netAmount)} />
                            <Row label="Cash collection" value={rs(item.totalCash)} />
                            <Row label="UPI collection" value={rs(item.totalUpi)} />
                            <Row label="Net cash" value={rs(item.netCash)} />
                            <Row label="Net UPI" value={rs(item.netUpi)} />
                            <Row label="Total expense" value={rs(item.totalExpense)} />
                            <Row label="Cash expense" value={rs(item.cashExpense)} />
                            <Row label="UPI expense" value={rs(item.upiExpense)} />
                            <Row label="Cash to UPI" value={rs(item.totalCashToUpiAmount)} />
                            <Row label="PayBingo" value={rs(item.totalPaybingoAmount)} />
                            <Row label="Total charge" value={rs(item.totalTransactionCharge)} />
                            <Row label="Cash charge" value={rs(item.totalTransactionChargeCash)} />
                            <Row label="UPI charge" value={rs(item.totalTransactionChargeUpi)} />
                        </div>

                        <h3 className="mb-2 mt-5 text-sm font-semibold">Reports ({item.reports.length})</h3>
                        {item.reports.length === 0 && (
                            <p className="text-sm text-muted-foreground">No report record saved for this day.</p>
                        )}

                        <div className="space-y-3">
                            {item.reports.map((report) => (
                                <div key={report.reportId} className="rounded-lg border p-3">
                                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-sm font-semibold">
                                            {report.type === "DS" ? "Daily Summary" : "Partner Earnings"}: {report.userName}
                                        </span>
                                        <EmailStatusBadge status={report.emailStatus} />
                                    </div>
                                    <Row label="Report ID" value={report.reportId} />
                                    <Row label="Shop" value={report.shopName} />
                                    <Row label="Generated" value={report.generatedAt} />
                                    <Row label="Emailed to" value={report.emailedTo} />
                                    {report.emailError && (
                                        <p className="mt-2 break-all text-xs text-destructive">{report.emailError}</p>
                                    )}

                                    {report.type === "PE" && (
                                        <>
                                            <Row label="Revenue by partner" value={rs(report.totalRevenue ?? 0)} />
                                            <Row label="Partner share" value={rs(report.totalMyShare ?? 0)} />
                                            {!!report.sharedEntries?.length && (
                                                <div className="mt-3 overflow-x-auto">
                                                    <table className="w-full text-xs">
                                                        <thead className="text-muted-foreground">
                                                            <tr>
                                                                <th className="py-1 text-left">Form</th>
                                                                <th className="text-left">Service</th>
                                                                <th className="text-right">Owner</th>
                                                                <th className="text-right">Partner</th>
                                                                <th className="text-right">Total</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {report.sharedEntries.map((entry, i) => (
                                                                <tr key={i} className="border-t">
                                                                    <td className="py-1">{entry.formName}</td>
                                                                    <td>{entry.serviceName}</td>
                                                                    <td className="text-right">{rs(entry.ownerShare)}</td>
                                                                    <td className="text-right">{rs(entry.partnerShare)}</td>
                                                                    <td className="text-right">{rs(entry.amount)}</td>
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}