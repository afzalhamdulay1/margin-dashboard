"use client";

import React from "react";
import { useData } from "../../context/DataContext";
import DataUploader from "../upload/DataUploader";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { isDataLoaded, isLoading } = useData();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="text-slate-400 animate-pulse font-medium">Loading Dashboard Data...</div>
      </div>
    );
  }

  if (!isDataLoaded) {
    return (
      <div className="py-4">
        <DataUploader />
      </div>
    );
  }

  return <>{children}</>;
}
