import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Bell, Check } from "lucide-react";
import api from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import PageHeader from "@/components/common/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Notifications() {
  const { t } = useI18n();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => api.get("/notifications").then((r) => setItems(r.data.items || [])).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const readAll = async () => { await api.put("/notifications/read-all"); toast.success(t("mark_all_read")); load(); };
  const readOne = async (id) => { await api.put(`/notifications/${id}/read`); load(); };

  return (
    <div className="max-w-2xl">
      <PageHeader title={t("notifications")}
        actions={<Button variant="outline" onClick={readAll} data-testid="mark-all-read" className="gap-2"><Check className="h-4 w-4" />{t("mark_all_read")}</Button>} />
      <div className="space-y-2">
        {loading ? <p className="text-muted-foreground">{t("loading")}</p>
        : items.length === 0 ? <Card className="p-10 text-center text-muted-foreground">{t("no_data")}</Card>
        : items.map((n) => (
          <Card key={n.id} onClick={() => n.status === "unread" && readOne(n.id)}
            className={cn("p-4 flex items-start gap-3 cursor-pointer transition-colors hover:bg-accent", n.status === "unread" && "border-l-4 border-l-primary")}>
            <div className="h-9 w-9 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0"><Bell className="h-4 w-4" /></div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm">{n.title}</p>
              <p className="text-sm text-muted-foreground">{n.message}</p>
              <p className="text-xs text-muted-foreground mt-1">{(n.created_at || "").slice(0, 16).replace("T", " ")}</p>
            </div>
            {n.status === "unread" && <span className="h-2 w-2 rounded-full bg-primary shrink-0 mt-2" />}
          </Card>
        ))}
      </div>
    </div>
  );
}
