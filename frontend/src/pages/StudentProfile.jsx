import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import api from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import PageHeader from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const Row = ({ label, value }) => (
  <div className="flex justify-between gap-4 py-2 border-b border-border/60 last:border-0">
    <span className="text-sm text-muted-foreground">{label}</span>
    <span className="text-sm font-medium text-right">{value ?? "-"}</span>
  </div>
);

export default function StudentProfile({ selfMode = false }) {
  const { id: paramId } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const [id, setId] = useState(paramId || null);
  const [student, setStudent] = useState(null);
  const [history, setHistory] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [grades, setGrades] = useState([]);

  useEffect(() => {
    (async () => {
      let sid = paramId;
      if (selfMode && !sid) {
        const { data } = await api.get("/dashboard");
        sid = data.student?.id;
      }
      if (!sid) return;
      setId(sid);
      const [s, h, a, g] = await Promise.all([
        api.get(`/students/${sid}`), api.get(`/students/${sid}/history`),
        api.get(`/students/${sid}/attendance`), api.get(`/students/${sid}/grades`),
      ]);
      setStudent(s.data); setHistory(h.data); setAttendance(a.data); setGrades(g.data);
    })().catch(() => {});
  }, [paramId, selfMode]);

  if (!student) return <p className="text-muted-foreground">{t("loading")}</p>;

  const g = student.gender === "L" ? "Male" : student.gender === "P" ? "Female" : "-";

  return (
    <div>
      {!selfMode && <Button variant="ghost" className="mb-4 gap-2" onClick={() => navigate(-1)}><ArrowLeft className="h-4 w-4" />Back</Button>}
      <PageHeader title={student.full_name}
        subtitle={`${student.nis || "-"} · ${student.class_name || "-"}`}
        actions={<StatusBadge value={student.student_status} />} />

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader className="items-center text-center">
            <div className="h-24 w-24 rounded-full bg-primary/10 text-primary flex items-center justify-center text-3xl font-bold font-display">
              {student.full_name?.[0]}
            </div>
            <CardTitle className="mt-3">{student.full_name}</CardTitle>
            <p className="text-sm text-muted-foreground">{student.class_name || "-"} · {student.academic_year_name || "-"}</p>
          </CardHeader>
          <CardContent>
            <Row label="NIS" value={student.nis} />
            <Row label="NISN" value={student.nisn} />
            <Row label="NIK" value={student.nik} />
            <Row label="Gender" value={g} />
            <Row label="Birth" value={`${student.birth_place || "-"}, ${student.birth_date || "-"}`} />
            <Row label="Religion" value={student.religion} />
            <Row label="Special Needs" value={student.special_needs} />
          </CardContent>
        </Card>

        <div className="lg:col-span-2">
          <Tabs defaultValue="detail">
            <TabsList>
              <TabsTrigger value="detail">Details</TabsTrigger>
              <TabsTrigger value="parents">Parents</TabsTrigger>
              <TabsTrigger value="history">Class History</TabsTrigger>
              <TabsTrigger value="attendance">Attendance</TabsTrigger>
              <TabsTrigger value="grades">Grades</TabsTrigger>
            </TabsList>

            <TabsContent value="detail">
              <Card><CardContent className="pt-6 grid sm:grid-cols-2 gap-x-8">
                <Row label="Address" value={student.street_address} />
                <Row label="RT/RW" value={`${student.rt || "-"}/${student.rw || "-"}`} />
                <Row label="Village" value={student.village} />
                <Row label="District" value={student.district} />
                <Row label="City" value={student.city} />
                <Row label="Province" value={student.province} />
                <Row label="Living" value={student.living_arrangement} />
                <Row label="Transportation" value={student.transportation} />
                <Row label="Phone" value={student.phone} />
                <Row label="Height/Weight" value={`${student.height || "-"} cm / ${student.weight || "-"} kg`} />
                <Row label="Registration Type" value={student.registration_type} />
                <Row label="Admission Date" value={student.admission_date} />
              </CardContent></Card>
            </TabsContent>

            <TabsContent value="parents">
              <Card><CardContent className="pt-6 space-y-4">
                {(student.parents || []).length === 0 ? <p className="text-muted-foreground">{t("no_data")}</p> :
                  student.parents.map((p) => (
                    <div key={p.id} className="rounded-lg border border-border p-4">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-semibold">{p.full_name}</p><StatusBadge value={p.relationship} />
                      </div>
                      <div className="grid sm:grid-cols-2 gap-x-8 text-sm">
                        <Row label="NIK" value={p.nik} /><Row label="Phone" value={p.phone} />
                        <Row label="Occupation" value={p.occupation} /><Row label="Education" value={p.education} />
                      </div>
                    </div>
                  ))}
              </CardContent></Card>
            </TabsContent>

            <TabsContent value="history">
              <Card className="overflow-hidden"><Table>
                <TableHeader><TableRow><TableHead>Academic Year</TableHead><TableHead>Class</TableHead><TableHead>Start</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {history.length === 0 ? <TableRow><TableCell colSpan={4} className="text-center py-8 text-muted-foreground">{t("no_data")}</TableCell></TableRow>
                  : history.map((h) => <TableRow key={h.id}><TableCell>{h.academic_year_name || "-"}</TableCell><TableCell>{h.class_name || "-"}</TableCell><TableCell>{(h.start_date || "").slice(0, 10)}</TableCell><TableCell><StatusBadge value={h.status} /></TableCell></TableRow>)}
                </TableBody>
              </Table></Card>
            </TabsContent>

            <TabsContent value="attendance">
              <Card className="overflow-hidden"><Table>
                <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Status</TableHead><TableHead>Note</TableHead></TableRow></TableHeader>
                <TableBody>
                  {attendance.length === 0 ? <TableRow><TableCell colSpan={3} className="text-center py-8 text-muted-foreground">{t("no_data")}</TableCell></TableRow>
                  : attendance.slice(0, 60).map((a) => <TableRow key={a.id}><TableCell>{a.date}</TableCell><TableCell><StatusBadge value={a.status} /></TableCell><TableCell className="text-muted-foreground">{a.note || "-"}</TableCell></TableRow>)}
                </TableBody>
              </Table></Card>
            </TabsContent>

            <TabsContent value="grades">
              <Card className="overflow-hidden"><Table>
                <TableHeader><TableRow><TableHead>Subject</TableHead><TableHead>Knowledge</TableHead><TableHead>Skill</TableHead><TableHead>Final</TableHead><TableHead>Grade</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
                <TableBody>
                  {grades.length === 0 ? <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">{t("no_data")}</TableCell></TableRow>
                  : grades.map((g) => <TableRow key={g.id}><TableCell>{g.subject_name}</TableCell><TableCell>{g.knowledge_score ?? "-"}</TableCell><TableCell>{g.skill_score ?? "-"}</TableCell><TableCell className="font-semibold">{g.final_score ?? "-"}</TableCell><TableCell>{g.grade || "-"}</TableCell><TableCell><StatusBadge value={g.status} /></TableCell></TableRow>)}
                </TableBody>
              </Table></Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
