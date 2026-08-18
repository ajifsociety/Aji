import React from "react";
import { cn } from "@/lib/utils";

const MAP = {
  approved: "bg-emerald-100 text-emerald-800 border-emerald-200",
  active: "bg-emerald-100 text-emerald-800 border-emerald-200",
  present: "bg-emerald-100 text-emerald-800 border-emerald-200",
  finalized: "bg-emerald-100 text-emerald-800 border-emerald-200",
  passed: "bg-emerald-100 text-emerald-800 border-emerald-200",
  graduated: "bg-emerald-100 text-emerald-800 border-emerald-200",
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  permission: "bg-blue-100 text-blue-800 border-blue-200",
  sick: "bg-orange-100 text-orange-800 border-orange-200",
  rejected: "bg-red-100 text-red-800 border-red-200",
  absent: "bg-red-100 text-red-800 border-red-200",
  failed: "bg-red-100 text-red-800 border-red-200",
  inactive: "bg-slate-100 text-slate-700 border-slate-200",
  transferred: "bg-purple-100 text-purple-800 border-purple-200",
  draft: "bg-slate-100 text-slate-700 border-slate-200",
  dispensation: "bg-cyan-100 text-cyan-800 border-cyan-200",
};

export default function StatusBadge({ value, className }) {
  if (!value) return <span className="text-muted-foreground">-</span>;
  const key = String(value).toLowerCase();
  const cls = MAP[key] || "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span
      data-testid={`status-${key}`}
      className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize", cls, className)}
    >
      {value}
    </span>
  );
}
