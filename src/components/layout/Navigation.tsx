"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  Briefcase, 
  Users, 
  PieChart, 
  Database, 
  Building2, 
  Settings, 
  Layers,
  Sparkles
} from "lucide-react";
import { useData } from "../../context/DataContext";

export default function Navigation() {
  const pathname = usePathname();
  const { isDataLoaded } = useData();

  const navItems = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "Projects", href: "/projects", icon: Briefcase },
    { name: "Departments", href: "/departments", icon: Building2 },
    { name: "Productivity", href: "/productivity", icon: Users },
    { name: "Categories", href: "/categories", icon: PieChart },
    { name: "Audit & Rates", href: "/audit", icon: Layers },
    { name: "Manage Data", href: "/upload", icon: Database },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  return (
    <header className="w-full border-b border-white/10 bg-slate-950/80 backdrop-blur-xl sticky top-0 z-50">
      <div className="w-full px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Brand / Logo Title */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="p-1.5 rounded-lg bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 group-hover:bg-indigo-600/30 transition-colors">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-display font-bold text-lg text-white tracking-tight">
              Margin<span className="text-indigo-400">Dashboard</span>
            </span>
            <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 hidden sm:inline-block">
              2025
            </span>
          </div>
        </Link>

        {/* Navigation Items (Single horizontal bar) */}
        {isDataLoaded && (
          <nav className="w-full md:w-auto overflow-x-auto">
            <ul className="flex items-center gap-1 md:gap-1.5 min-w-max">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <li key={item.name}>
                    <Link 
                      href={item.href}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        isActive 
                          ? "bg-indigo-600 text-white shadow-sm shadow-indigo-500/20 font-semibold" 
                          : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{item.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
      </div>
    </header>
  );
}
