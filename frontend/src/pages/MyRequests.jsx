import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import PageHeader from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function MyRequests() {
  const { t } = useI18n();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.get("/attendance/requests").then((r) => setItems(r.data)).finally(() => setLoading(false));
  }, []);
  return (
    <div>
      <PageHeader title={t("attendance_requests")} subtitle="Status of your submitted requests" />
      <Card className="overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Student</TableHead><TableHead>Type</TableHead><TableHead>Date</TableHead>
              <TableHead>Reason</TableHead><TableHead>Status</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {loading ? <TableRow><TableCell colSpan={5} className="text-center py-10 text-muted-foreground">{t("loading")}</TableCell></TableRow>
              : items.length === 0 ? <TableRow><TableCell colSpan={5} className="text-center py-10 text-muted-foreground">{t("no_data")}</TableCell></TableRow>
              : items.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.student_name}</TableCell>
                  <TableCell><StatusBadge value={r.request_type} /></TableCell>
                  <TableCell>{r.date}</TableCell>
                  <TableCell className="text-muted-foreground">{r.reason || "-"}</TableCell>
                  <TableCell><StatusBadge value={r.status} />{r.rejection_reason && <p className="text-xs text-muted-foreground mt-1">{r.rejection_reason}</p>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
