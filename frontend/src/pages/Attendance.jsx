import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Save } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { ATTENDANCE_STATUS } from "@/lib/options";
import PageHeader from "@/components/common/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const STATUS_COLORS = {
  Present: "bg-emerald-600 hover:bg-emerald-700 text-white",
  Permission: "bg-blue-600 hover:bg-blue-700 text-white",
  Sick: "bg-orange-500 hover:bg-orange-600 text-white",
  Absent: "bg-red-600 hover:bg-red-700 text-white",
  Dispensation: "bg-cyan-600 hover:bg-cyan-700 text-white",
};

export default function Attendance() {
  const { t } = useI18n();
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => { api.get("/classes").then((r) => setClasses(r.data)).catch(() => {}); }, []);

  const loadStudents = async (cid) => {
    setClassId(cid); setLoading(true);
    try {
      const [sRes, aRes] = await Promise.all([
        api.get("/students", { params: { class_id: cid, limit: 500 } }),
        api.get("/attendance", { params: { class_id: cid, date } }),
      ]);
      const list = sRes.data.items || [];
      setStudents(list);
      const existing = {};
      (aRes.data || []).forEach((a) => { existing[a.student_id] = a.status; });
      const m = {};
      list.forEach((s) => { m[s.id] = existing[s.id] || "Present"; });
      setMarks(m);
    } catch (e) { toast.error(apiError(e.response?.data?.detail)); }
    finally { setLoading(false); }
  };

  const save = async () => {
    if (!classId) { toast.error("Select a class"); return; }
    setSaving(true);
    try {
      const records = students.map((s) => ({ student_id: s.id, status: marks[s.id] || "Present" }));
      await api.post("/attendance/bulk", { date, class_id: classId, records });
      toast.success(`Attendance saved for ${records.length} students`);
    } catch (e) { toast.error(apiError(e.response?.data?.detail)); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <PageHeader title={t("record_attendance")} subtitle="Presensi Harian"
        actions={students.length > 0 && <Button data-testid="save-attendance" onClick={save} disabled={saving} className="gap-2"><Save className="h-4 w-4" />{t("save")}</Button>} />
      <Card className="p-4 mb-4 flex flex-wrap gap-4 items-end">
        <div className="space-y-1.5"><Label>Class</Label>
          <Select value={classId} onValueChange={loadStudents}>
            <SelectTrigger className="w-48" data-testid="att-class"><SelectValue placeholder="Select class" /></SelectTrigger>
            <SelectContent>{classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5"><Label>Date</Label>
          <Input type="date" value={date} className="w-44" data-testid="att-date"
            onChange={(e) => { setDate(e.target.value); if (classId) loadStudents(classId); }} />
        </div>
      </Card>

      {loading ? <p className="text-muted-foreground">{t("loading")}</p>
      : students.length === 0 ? <Card className="p-10 text-center text-muted-foreground">Select a class to record attendance</Card>
      : (
        <Card className="overflow-hidden">
          <Table>
            <TableHeader><TableRow><TableHead>Student</TableHead><TableHead>NIS</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {students.map((s) => (
                <TableRow key={s.id} data-testid={`att-student-${s.id}`}>
                  <TableCell className="font-medium">{s.full_name}</TableCell>
                  <TableCell className="text-muted-foreground">{s.nis || "-"}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {ATTENDANCE_STATUS.map((st) => (
                        <button key={st} data-testid={`mark-${s.id}-${st}`}
                          onClick={() => setMarks((m) => ({ ...m, [s.id]: st }))}
                          className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${marks[s.id] === st ? STATUS_COLORS[st] : "bg-muted text-muted-foreground hover:bg-accent"}`}>
                          {st}
                        </button>
                      ))}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}
