"use client";

import React from "react";
import { useData } from "../context/DataContext";
import DataUploader from "../components/upload/DataUploader";
import DashboardOverview from "../components/dashboard/DashboardOverview";

export default function HomePage() {
  const { isDataLoaded, isLoading } = useData();

  return (
    <>
      {isLoading ? (
        <div className="flex items-center justify-center min-h-100">
          <div className="text-slate-400 animate-pulse font-medium">Loading Dashboard Data...</div>
        </div>
      ) : !isDataLoaded ? (
        <DataUploader />
      ) : (
        <DashboardOverview />
      )}
    </>
  );
}
