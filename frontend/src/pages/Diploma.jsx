import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Printer, Download } from "lucide-react";
import api, { API, apiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/context/AuthContext";
import PageHeader from "@/components/common/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

export default function Diploma() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [students, setStudents] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({});
  const [transcript, setTranscript] = useState(null);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const load = () => api.get("/diplomas").then((r) => setItems(r.data));
  useEffect(() => { load(); api.get("/students", { params: { limit: 500 } }).then((r) => setStudents(r.data.items || [])); }, []);

  const submit = async () => {
    if (!form.student_id) { toast.error("Select a student"); return; }
    try { await api.post("/diplomas", form); toast.success(t("save_success")); setOpen(false); setForm({}); load(); }
    catch (e) { toast.error(apiError(e.response?.data?.detail)); }
  };

  const viewTranscript = async (sid) => {
    const { data } = await api.get(`/diplomas/${sid}/transcript`);
    setTranscript(data);
  };

  return (
    <div>
      <PageHeader title={t("diploma")} subtitle="Ijazah & Transkrip"
        actions={user.role === "admin" && <Button onClick={() => setOpen(true)} className="gap-2" data-testid="diploma-add"><Plus className="h-4 w-4" />{t("add")}</Button>} />
      <Card className="overflow-hidden mb-6 print:hidden">
        <Table>
          <TableHeader><TableRow><TableHead>Student</TableHead><TableHead>Diploma No.</TableHead><TableHead>Graduation Date</TableHead><TableHead>Average</TableHead><TableHead className="text-right">{t("actions")}</TableHead></TableRow></TableHeader>
          <TableBody>
            {items.length === 0 ? <TableRow><TableCell colSpan={5} className="text-center py-10 text-muted-foreground">{t("no_data")}</TableCell></TableRow>
            : items.map((d) => <TableRow key={d.id}><TableCell className="font-medium">{d.student_name}</TableCell><TableCell>{d.diploma_number || "-"}</TableCell><TableCell>{d.graduation_date || "-"}</TableCell><TableCell>{d.average_score ?? "-"}</TableCell>
              <TableCell className="text-right"><Button size="sm" variant="outline" onClick={() => viewTranscript(d.student_id)} data-testid={`transcript-${d.student_id}`}>Transcript</Button></TableCell></TableRow>)}
          </TableBody>
        </Table>
      </Card>

      {transcript && (
        <Card className="max-w-4xl mx-auto print:shadow-none print:border-0">
          <CardContent className="p-8">
            <div className="flex justify-end gap-2 mb-4 print:hidden">
              <Button size="sm" variant="outline" onClick={() => window.open(`${API}/diplomas/${transcript.student.id}/transcript/pdf`, "_blank")} className="gap-2" data-testid="diploma-pdf"><Download className="h-4 w-4" />{t("download_pdf")}</Button>
              <Button size="sm" onClick={() => window.print()} className="gap-2"><Printer className="h-4 w-4" />{t("print")}</Button>
            </div>
            <div className="text-center border-b-2 border-primary pb-4 mb-6">
              <h2 className="text-lg font-bold font-display">{transcript.school?.name}</h2>
              <p className="text-sm text-muted-foreground">{transcript.school?.address}</p>
              <p className="mt-2 font-semibold">TRANSKRIP NILAI IJAZAH</p>
            </div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm mb-6">
              <p><span className="text-muted-foreground">Name:</span> <b>{transcript.student.full_name}</b></p>
              <p><span className="text-muted-foreground">Birth:</span> <b>{transcript.student.birth_place}, {transcript.student.birth_date}</b></p>
              <p><span className="text-muted-foreground">Parent:</span> <b>{transcript.parent_name || "-"}</b></p>
              <p><span className="text-muted-foreground">NISN:</span> <b>{transcript.student.nisn || "-"}</b></p>
              <p><span className="text-muted-foreground">Diploma No.:</span> <b>{transcript.diploma?.diploma_number || "-"}</b></p>
              <p><span className="text-muted-foreground">Graduation:</span> <b>{transcript.graduation?.graduation_date || "-"}</b></p>
            </div>
            <table className="w-full text-sm border-collapse">
              <thead><tr className="bg-accent text-left"><th className="border border-border p-2 w-10">No</th><th className="border border-border p-2">Subject</th><th className="border border-border p-2 w-28 text-center">Score</th></tr></thead>
              <tbody>
                {transcript.rows.map((r, i) => <tr key={i}><td className="border border-border p-2 text-center">{i + 1}</td><td className="border border-border p-2">{r.subject}</td><td className="border border-border p-2 text-center">{r.score}</td></tr>)}
              </tbody>
              <tfoot><tr className="font-semibold bg-muted"><td colSpan={2} className="border border-border p-2 text-right">Average</td><td className="border border-border p-2 text-center">{transcript.average_score}</td></tr></tfoot>
            </table>
            <div className="flex justify-between mt-12 text-sm text-center">
              <div><p>Date: {transcript.diploma?.print_date || "-"}</p></div>
              <div><p>Principal</p><div className="h-16" /><p className="border-t border-foreground pt-1">{transcript.school?.principal || "(...........)"}</p></div>
            </div>
          </CardContent>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("add")} {t("diploma")}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5"><Label>Student *</Label>
              <Select value={form.student_id || ""} onValueChange={(v) => set("student_id", v)}>
                <SelectTrigger data-testid="diploma-student"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{students.map((s) => <SelectItem key={s.id} value={s.id}>{s.full_name}</SelectItem>)}</SelectContent></Select></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5"><Label>Diploma Number</Label><Input value={form.diploma_number || ""} onChange={(e) => set("diploma_number", e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Graduation Date</Label><Input type="date" value={form.graduation_date || ""} onChange={(e) => set("graduation_date", e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Print Date</Label><Input type="date" value={form.print_date || ""} onChange={(e) => set("print_date", e.target.value)} /></div>
              <div className="space-y-1.5"><Label>Collection Date</Label><Input type="date" value={form.collection_date || ""} onChange={(e) => set("collection_date", e.target.value)} /></div>
            </div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>{t("cancel")}</Button><Button onClick={submit} data-testid="diploma-save">{t("save")}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
