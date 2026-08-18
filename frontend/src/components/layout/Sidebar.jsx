import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import * as Icons from "lucide-react";
import { GraduationCap } from "lucide-react";
import { NAV } from "@/lib/options";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

export default function Sidebar({ onNavigate }) {
  const { user } = useAuth();
  const { t } = useI18n();
  const items = NAV[user?.role] || [];

  return (
    <div className="flex h-full flex-col bg-card border-r border-border">
      <div className="flex items-center gap-3 px-6 h-16 border-b border-border shrink-0">
        <div className="h-9 w-9 rounded-lg overflow-hidden flex items-center justify-center">
          <img src="/logo.png" alt="tasB" className="h-9 w-9 object-contain" />
        </div>
        <div>
          <p className="font-display font-bold text-base leading-tight">{t("app_name")}</p>
          <p className="text-[11px] text-muted-foreground leading-tight">{t("app_sub")}</p>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto scrollbar-thin py-4 px-3 space-y-1">
        {items.map((item) => {
          const Icon = Icons[item.icon] || Icons.Circle;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              onClick={onNavigate}
              data-testid={`nav-${item.key.replace(/_/g, "-")}`}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span className="truncate">{t(item.key)}</span>
            </NavLink>
          );
        })}
      </nav>
      <div className="p-4 border-t border-border">
        <p className="text-[11px] text-muted-foreground text-center">tasB · v1.0</p>
      </div>
    </div>
  );
}
