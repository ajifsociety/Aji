import React from "react";
import * as Icons from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function StatCard({ label, value, icon = "Circle", tone = "primary", testId }) {
  const Icon = Icons[icon] || Icons.Circle;
  const tones = {
    primary: "bg-primary/10 text-primary",
    secondary: "bg-secondary/10 text-secondary",
    amber: "bg-amber-100 text-amber-700",
    red: "bg-red-100 text-red-700",
    emerald: "bg-emerald-100 text-emerald-700",
    purple: "bg-purple-100 text-purple-700",
  };
  return (
    <Card
      data-testid={testId}
      className="p-6 flex items-center gap-4 transition-transform duration-200 hover:-translate-y-1 hover:shadow-md"
    >
      <div className={cn("h-12 w-12 rounded-xl flex items-center justify-center shrink-0", tones[tone] || tones.primary)}>
        <Icon className="h-6 w-6" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground truncate">{label}</p>
        <p className="text-2xl font-bold font-display text-foreground">{value ?? 0}</p>
      </div>
    </Card>
  );
}
