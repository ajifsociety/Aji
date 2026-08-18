import React, { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { Check, X } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import PageHeader from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

export default function AttendanceRequests() {
  const { t } = useI18n();
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [rejectId, setRejectId] = useState(null);
  const [reason, setReason] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/attendance/requests", { params: { status: filter } });
      setItems(data);
    } catch (e) { toast.error(apiError(e.response?.data?.detail)); }
    finally { setLoading(false); }
  }, [filter]);
  useEffect(() => { load(); }, [load]);

  const approve = async (id) => {
    try { await api.put(`/attendance/requests/${id}/approve`); toast.success("Approved & attendance updated"); load(); }
    catch (e) { toast.error(apiError(e.response?.data?.detail)); }
  };
  const doReject = async () => {
    try { await api.put(`/attendance/requests/${rejectId}/reject`, { reason }); toast.success("Rejected"); setRejectId(null); setReason(""); load(); }
    catch (e) { toast.error(apiError(e.response?.data?.detail)); }
  };

  return (
    <div>
      <PageHeader title={t("attendance_requests")} subtitle="Review parent submissions" />
      <Tabs value={filter || "all"} onValueChange={(v) => setFilter(v === "all" ? "" : v)} className="mb-4">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="Pending" data-testid="filter-pending">{t("pending")}</TabsTrigger>
          <TabsTrigger value="Approved">{t("approved")}</TabsTrigger>
          <TabsTrigger value="Rejected">{t("rejected")}</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Student</TableHead><TableHead>Type</TableHead><TableHead>Date</TableHead>
              <TableHead>Reason</TableHead><TableHead>Status</TableHead><TableHead className="text-right">{t("actions")}</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {loading ? <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">{t("loading")}</TableCell></TableRow>
              : items.length === 0 ? <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">{t("no_data")}</TableCell></TableRow>
              : items.map((r) => (
                <TableRow key={r.id} data-testid={`request-row-${r.id}`}>
                  <TableCell className="font-medium">{r.student_name}</TableCell>
                  <TableCell><StatusBadge value={r.request_type} /></TableCell>
                  <TableCell>{r.date}</TableCell>
                  <TableCell className="max-w-[200px] truncate text-muted-foreground">{r.reason || r.description || "-"}</TableCell>
                  <TableCell><StatusBadge value={r.status} />{r.status === "Rejected" && r.rejection_reason && <p className="text-xs text-muted-foreground mt-1">{r.rejection_reason}</p>}</TableCell>
                  <TableCell className="text-right">
                    {r.status === "Pending" && (
                      <div className="flex justify-end gap-1">
                        <Button data-testid={`approve-${r.id}`} size="sm" className="gap-1 bg-emerald-600 hover:bg-emerald-700" onClick={() => approve(r.id)}><Check className="h-4 w-4" />{t("approve")}</Button>
                        <Button data-testid={`reject-${r.id}`} size="sm" variant="outline" className="gap-1 text-destructive border-destructive/40" onClick={() => setRejectId(r.id)}><X className="h-4 w-4" />{t("reject")}</Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={!!rejectId} onOpenChange={(o) => !o && setRejectId(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("reject")} Request</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <Label>Rejection Reason</Label>
            <Textarea data-testid="reject-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Supporting document required." />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectId(null)}>{t("cancel")}</Button>
            <Button data-testid="confirm-reject" onClick={doReject} className="bg-destructive hover:bg-destructive/90">{t("reject")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
