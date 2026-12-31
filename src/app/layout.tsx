import type { Metadata } from "next";
import { Archivo, Commissioner, Spline_Sans_Mono } from "next/font/google";
import { FiCheckSquare, FiAlertCircle } from "react-icons/fi";
import { Toaster } from "sonner";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-archivo",
  display: "swap",
});

const commissioner = Commissioner({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-commissioner",
  display: "swap",
});

const splineSansMono = Spline_Sans_Mono({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-spline-sans-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ByteBahi - Business & User Management Dashboard",
  description:
    "Track daily Cash & UPI collections, partner revenue shares, transactions, and shop expenses with ByteBahi.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`dark ${archivo.variable} ${commissioner.variable} ${splineSansMono.variable}`}
    >
      <body className="font-body antialiased">
        {children}
        <Toaster
          theme="dark"
          position="top-right"
          icons={{
            success: <FiCheckSquare className="h-5 w-5 shrink-0 text-success" />,
            error: <FiAlertCircle className="h-5 w-5 shrink-0 text-danger" />,
          }}
          toastOptions={{
            unstyled: false,
            classNames: {
              toast:
                "!bg-surface !border !border-border !text-foreground shadow-card",
              success:
                "!bg-success/15 !border-success/50 !text-success [&_[data-title]]:!text-foreground [&_[data-description]]:!text-foreground/80",
              error:
                "!bg-danger/15 !border-danger/50 !text-danger [&_[data-title]]:!text-foreground [&_[data-description]]:!text-foreground/80",
            },
          }}
        />
      </body>
    </html>
  );
}