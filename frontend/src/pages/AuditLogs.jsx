import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import PageHeader from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function AuditLogs() {
  const { t } = useI18n();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api.get("/audit-logs").then((r) => setItems(r.data)).finally(() => setLoading(false)); }, []);
  return (
    <div>
      <PageHeader title={t("audit_logs")} subtitle="Riwayat aktivitas sistem" />
      <Card className="overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Time</TableHead><TableHead>User</TableHead><TableHead>Role</TableHead>
              <TableHead>Action</TableHead><TableHead>Module</TableHead><TableHead>IP</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {loading ? <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">{t("loading")}</TableCell></TableRow>
              : items.length === 0 ? <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">{t("no_data")}</TableCell></TableRow>
              : items.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{(l.created_at || "").slice(0, 19).replace("T", " ")}</TableCell>
                  <TableCell className="font-medium">{l.user_name || "-"}</TableCell>
                  <TableCell><StatusBadge value={l.role} /></TableCell>
                  <TableCell><span className="text-sm font-semibold capitalize">{l.action}</span></TableCell>
                  <TableCell className="text-muted-foreground">{l.module}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{l.ip_address || "-"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
