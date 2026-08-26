import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";
import { DataProvider } from "../context/DataContext";
import Navigation from "../components/layout/Navigation";
import AppShell from "../components/layout/AppShell";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });

export const metadata: Metadata = {
  title: "Agency Margin & Cost Dashboard",
  description: "Executive agency dashboard for project profitability, utilization, and cost rate reconciliation",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable} dark`}>
      <body className="bg-slate-950 text-slate-100 min-h-screen selection:bg-indigo-500/30 selection:text-indigo-200 antialiased font-sans bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950 flex flex-col">
        <DataProvider>
          {/* Full-width sticky navigation bar */}
          <Navigation />

          {/* Page Content Container */}
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 relative z-10">
            <main className="animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">
              <AppShell>
                {children}
              </AppShell>
            </main>
          </div>
          
          {/* Ambient Background Glows */}
          <div className="fixed top-0 left-1/2 -translate-x-1/2 w-200 h-100 bg-indigo-500/20 blur-[120px] rounded-full pointer-events-none -z-10 mix-blend-screen" />
          <div className="fixed bottom-0 right-0 w-150 h-150 bg-emerald-500/10 blur-[150px] rounded-full pointer-events-none -z-10 mix-blend-screen" />
        </DataProvider>
      </body>
    </html>
  );
}
