import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";
import { DataProvider } from "../context/DataContext";
import Navigation from "../components/layout/Navigation";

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
      <body className="bg-slate-950 text-slate-100 min-h-screen selection:bg-indigo-500/30 selection:text-indigo-200 antialiased font-sans bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950">
        <DataProvider>
          <div className="max-w-7xl mx-auto p-4 md:p-8 lg:p-12 relative z-10">
            <header className="mb-10 flex flex-col gap-8">
              <div className="w-full pb-4 border-b border-white/5">
                <Navigation />
              </div>
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold uppercase tracking-widest mb-4">
                  Internal Tooling
                </div>
                <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white font-display">Agency Margin Dashboard</h1>
              </div>
            </header>
            <main className="animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">
              {children}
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
