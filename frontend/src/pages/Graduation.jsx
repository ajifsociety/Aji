import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/context/AuthContext";
import PageHeader from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

export default function Graduation() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [students, setStudents] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ status: "Passed" });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const load = () => api.get("/graduations").then((r) => setItems(r.data));
  useEffect(() => { load(); api.get("/students", { params: { limit: 500 } }).then((r) => setStudents(r.data.items || [])); }, []);

  const submit = async () => {
    if (!form.student_id) { toast.error("Select a student"); return; }
    try { await api.post("/graduations", form); toast.success(t("save_success")); setOpen(false); setForm({ status: "Passed" }); load(); }
    catch (e) { toast.error(apiError(e.response?.data?.detail)); }
  };

  return (
    <div>
      <PageHeader title={t("graduation")} subtitle="Kelulusan"
        actions={user.role === "admin" && <Button onClick={() => setOpen(true)} className="gap-2" data-testid="grad-add"><Plus className="h-4 w-4" />{t("add")}</Button>} />
      <Card className="overflow-hidden">
        <Table>
          <TableHeader><TableRow><TableHead>Student</TableHead><TableHead>Status</TableHead><TableHead>Date</TableHead><TableHead>Year</TableHead><TableHead>Final Avg</TableHead><TableHead>Exam No.</TableHead></TableRow></TableHeader>
          <TableBody>
            {items.length === 0 ? <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">{t("no_data")}</TableCell></TableRow>
            : items.map((g) => <TableRow key={g.id}><TableCell className="font-medium">{g.student_name}</TableCell><TableCell><StatusBadge value={g.status} /></TableCell><TableCell>{g.graduation_date || "-"}</TableCell><TableCell>{g.graduation_year || "-"}</TableCell><TableCell>{g.final_average ?? "-"}</TableCell><TableCell>{g.exam_number || "-"}</TableCell></TableRow>)}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("add")} {t("graduation")}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5"><Label>Student *</Label>
              <Select value={form.student_id || ""} onValueChange={(v) => set("student_id", v)}>
                <SelectTrigger data-testid="grad-student"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{students.map((s) => <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>)}</SelectContent></Select></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5"><Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => set("status", v)}><SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["Passed", "Failed", "Not Graduated"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-1.5"><Label>Graduation Date</Label><Input type="date" value={form.graduation_date || ""} onChange={(e) => set("graduation_date", e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Graduation Year</Label><Input value={form.graduation_year || ""} onChange={(e) => set("graduation_year", e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Final Average</Label><Input type="number" value={form.final_average || ""} onChange={(e) => set("final_average", Number(e.target.value))} /></div>
              <div className="space-y-1.5"><Label>Exam Number</Label><Input value={form.exam_number || ""} onChange={(e) => set("exam_number", e.target.value)} /></div>
            </div>
            <div className="space-y-1.5"><Label>Notes</Label><Textarea value={form.notes || ""} onChange={(e) => set("notes", e.target.value)} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>{t("cancel")}</Button><Button onClick={submit} data-testid="grad-save">{t("save")}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
