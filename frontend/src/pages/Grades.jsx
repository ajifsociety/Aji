import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Save, Lock } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import PageHeader from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function Grades() {
  const { t } = useI18n();
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [years, setYears] = useState([]);
  const [sel, setSel] = useState({ class_id: "", subject_id: "", semester_id: "" });
  const [students, setStudents] = useState([]);
  const [rows, setRows] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get("/classes").then((r) => setClasses(r.data));
    api.get("/subjects").then((r) => setSubjects(r.data));
    api.get("/semesters").then((r) => setSemesters(r.data));
    api.get("/academic-years").then((r) => setYears(r.data));
  }, []);

  const canLoad = sel.class_id && sel.subject_id && sel.semester_id;

  const load = async () => {
    if (!canLoad) { toast.error("Select class, subject and semester"); return; }
    const [sRes, gRes] = await Promise.all([
      api.get("/students", { params: { class_id: sel.class_id, limit: 500 } }),
      api.get("/grades", { params: { class_id: sel.class_id, subject_id: sel.subject_id, semester_id: sel.semester_id } }),
    ]);
    const list = sRes.data.items || [];
    setStudents(list);
    const map = {};
    (gRes.data || []).forEach((g) => { map[g.student_id] = { knowledge: g.knowledge_score, skill: g.skill_score, final: g.final_score, grade: g.grade, status: g.status, id: g.id }; });
    const r = {};
    list.forEach((s) => { r[s.id] = map[s.id] || { knowledge: "", skill: "", status: "Draft" }; });
    setRows(r);
  };

  const setCell = (sid, key, val) => setRows((r) => ({ ...r, [sid]: { ...r[sid], [key]: val } }));

  const saveRow = async (sid, finalize = false) => {
    const row = rows[sid];
    const activeYear = years.find((y) => y.status === "active");
    setSaving(true);
    try {
      const payload = {
        student_id: sid, subject_id: sel.subject_id, semester_id: sel.semester_id,
        academic_year_id: activeYear?.id || (years[0] && years[0].id), class_id: sel.class_id,
        knowledge_score: row.knowledge ? Number(row.knowledge) : null,
        skill_score: row.skill ? Number(row.skill) : null,
        status: finalize ? "Finalized" : "Draft",
      };
      await api.post("/grades", payload);
      toast.success(`Saved ${finalize ? "& finalized" : "draft"}`);
      load();
    } catch (e) { toast.error(apiError(e.response?.data?.detail)); }
    finally { setSaving(false); }
  };

  const saveAll = async () => {
    for (const s of students) await saveRow(s.id, false);
  };

  return (
    <div>
      <PageHeader title={t("grades")} subtitle="Input Nilai Rapor"
        actions={students.length > 0 && <Button onClick={saveAll} disabled={saving} className="gap-2"><Save className="h-4 w-4" />Save All Draft</Button>} />
      <Card className="p-4 mb-4 flex flex-wrap gap-4 items-end">
        <div className="space-y-1.5"><Label>Class</Label>
          <Select value={sel.class_id} onValueChange={(v) => setSel((s) => ({ ...s, class_id: v }))}>
            <SelectTrigger className="w-40" data-testid="grade-class"><SelectValue placeholder="Class" /></SelectTrigger>
            <SelectContent>{classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1.5"><Label>Subject</Label>
          <Select value={sel.subject_id} onValueChange={(v) => setSel((s) => ({ ...s, subject_id: v }))}>
            <SelectTrigger className="w-56" data-testid="grade-subject"><SelectValue placeholder="Subject" /></SelectTrigger>
            <SelectContent>{subjects.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div>
        <div className="space-y-1.5"><Label>Semester</Label>
          <Select value={sel.semester_id} onValueChange={(v) => setSel((s) => ({ ...s, semester_id: v }))}>
            <SelectTrigger className="w-40" data-testid="grade-semester"><SelectValue placeholder="Semester" /></SelectTrigger>
            <SelectContent>{semesters.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div>
        <Button variant="secondary" onClick={load} data-testid="grade-load">Load Students</Button>
      </Card>

      {students.length === 0 ? <Card className="p-10 text-center text-muted-foreground">Select filters and load students</Card>
      : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto scrollbar-thin">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Student</TableHead><TableHead>Knowledge</TableHead><TableHead>Skill</TableHead>
                <TableHead>Final</TableHead><TableHead>Grade</TableHead><TableHead>Status</TableHead><TableHead className="text-right">{t("actions")}</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {students.map((s) => {
                  const row = rows[s.id] || {};
                  const finalized = row.status === "Finalized";
                  return (
                    <TableRow key={s.id} data-testid={`grade-row-${s.id}`}>
                      <TableCell className="font-medium">{s.full_name}</TableCell>
                      <TableCell><Input type="number" className="w-20" data-testid={`grade-k-${s.id}`} value={row.knowledge ?? ""} disabled={finalized} onChange={(e) => setCell(s.id, "knowledge", e.target.value)} /></TableCell>
                      <TableCell><Input type="number" className="w-20" value={row.skill ?? ""} disabled={finalized} onChange={(e) => setCell(s.id, "skill", e.target.value)} /></TableCell>
                      <TableCell className="font-semibold">{row.final ?? "-"}</TableCell>
                      <TableCell>{row.grade || "-"}</TableCell>
                      <TableCell><StatusBadge value={row.status} /></TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="outline" data-testid={`grade-save-${s.id}`} onClick={() => saveRow(s.id, false)} disabled={finalized}>{t("save")}</Button>
                          <Button size="sm" className="gap-1" data-testid={`grade-finalize-${s.id}`} onClick={() => saveRow(s.id, true)}><Lock className="h-3 w-3" />{t("finalize")}</Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}
    </div>
  );
}
