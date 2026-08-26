"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Briefcase, Users, PieChart, Database, Building2, Settings, Layers } from "lucide-react";
import { useData } from "../../context/DataContext";

export default function Navigation() {
  const pathname = usePathname();
  const { isDataLoaded } = useData();

  if (!isDataLoaded) return null;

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
    <nav>
      <ul className="flex flex-wrap gap-2 md:space-x-6 md:gap-0">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <li key={item.name}>
              <Link 
                href={item.href}
                className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive 
                    ? "bg-slate-800 text-white" 
                    : "text-slate-400 hover:text-white hover:bg-slate-800/50"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
