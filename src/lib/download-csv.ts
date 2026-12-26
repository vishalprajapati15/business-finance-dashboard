import { toast } from "sonner";

export async function downloadCsv(url: string, filename: string): Promise<void> {
    try {
        const res = await fetch(url);
        if (!res.ok) {
            const errBody = await res.json().catch(() => ({}));
            throw new Error(errBody.error ?? "Failed to export CSV.");
        }

        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(objectUrl);
        toast.success("CSV exported.");
    } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to export CSV.");
    }
}