import React, { useEffect, useState } from "react";
import { Printer, Download } from "lucide-react";
import api, { API } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import PageHeader from "@/components/common/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function ReportCard({ selfMode = false }) {
  const { t } = useI18n();
  const [students, setStudents] = useState([]);
  const [studentId, setStudentId] = useState("");
  const [data, setData] = useState(null);

  useEffect(() => {
    (async () => {
      if (selfMode) {
        const { data } = await api.get("/dashboard");
        if (data.student?.id) { setStudentId(data.student.id); loadCard(data.student.id); }
      } else {
        const { data } = await api.get("/students", { params: { limit: 500 } });
        setStudents(data.items || []);
      }
    })().catch(() => {});
  }, [selfMode]);

  const loadCard = async (sid) => {
    setStudentId(sid);
    const { data } = await api.get(`/report-card/${sid}`);
    setData(data);
  };

  return (
    <div>
      <div className="print:hidden">
        <PageHeader title={t("report_card")} subtitle="Rapor Siswa"
          actions={data && <div className="flex gap-2">
            <Button variant="outline" onClick={() => window.open(`${API}/report-card/${studentId}/pdf`, "_blank")} className="gap-2" data-testid="report-pdf"><Download className="h-4 w-4" />{t("download_pdf")}</Button>
            <Button onClick={() => window.print()} className="gap-2" data-testid="print-report"><Printer className="h-4 w-4" />{t("print")}</Button>
          </div>} />
        {!selfMode && (
          <Card className="p-4 mb-4 max-w-md">
            <Select value={studentId} onValueChange={loadCard}>
              <SelectTrigger data-testid="report-student"><SelectValue placeholder="Select student" /></SelectTrigger>
              <SelectContent>{students.map((s) => <SelectItem key={s.id} value={s.id}>{s.full_name} ({s.class_name || "-"})</SelectItem>)}</SelectContent>
            </Select>
          </Card>
        )}
      </div>

      {!data ? <Card className="p-10 text-center text-muted-foreground print:hidden">Select a student to view the report card</Card>
      : (
        <Card className="max-w-4xl mx-auto print:shadow-none print:border-0">
          <CardContent className="p-8">
            <div className="text-center border-b-2 border-primary pb-4 mb-6">
              <h2 className="text-xl font-bold font-display">{data.school?.name}</h2>
              <p className="text-sm text-muted-foreground">{data.school?.address}</p>
              <p className="mt-2 font-semibold">LAPORAN HASIL BELAJAR (RAPOR)</p>
            </div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm mb-6">
              <p><span className="text-muted-foreground">Name:</span> <b>{data.student.full_name}</b></p>
              <p><span className="text-muted-foreground">Class:</span> <b>{data.class_name || "-"}</b></p>
              <p><span className="text-muted-foreground">Student No.:</span> <b>{data.student.student_number || data.student.nis || "-"}</b></p>
              <p><span className="text-muted-foreground">NISN:</span> <b>{data.student.nisn || "-"}</b></p>
            </div>
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-accent text-left">
                  <th className="border border-border p-2 w-10">No</th>
                  <th className="border border-border p-2">Subject</th>
                  <th className="border border-border p-2 w-24 text-center">Knowledge</th>
                  <th className="border border-border p-2 w-24 text-center">Skill</th>
                  <th className="border border-border p-2 w-20 text-center">Final</th>
                  <th className="border border-border p-2 w-16 text-center">Grade</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.length === 0 ? <tr><td colSpan={6} className="border border-border p-4 text-center text-muted-foreground">No grades recorded</td></tr>
                : data.rows.map((r, i) => (
                  <tr key={i}>
                    <td className="border border-border p-2 text-center">{i + 1}</td>
                    <td className="border border-border p-2">{r.subject}</td>
                    <td className="border border-border p-2 text-center">{r.knowledge_score ?? "-"}</td>
                    <td className="border border-border p-2 text-center">{r.skill_score ?? "-"}</td>
                    <td className="border border-border p-2 text-center font-semibold">{r.final_score ?? "-"}</td>
                    <td className="border border-border p-2 text-center">{r.grade || "-"}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-semibold bg-muted">
                  <td colSpan={4} className="border border-border p-2 text-right">Total / Average</td>
                  <td className="border border-border p-2 text-center">{data.total_score}</td>
                  <td className="border border-border p-2 text-center">{data.average_score}</td>
                </tr>
              </tfoot>
            </table>
            <div className="flex justify-end mt-12 text-sm text-center">
              <div>
                <p>Homeroom Teacher</p>
                <div className="h-16" />
                <p className="border-t border-foreground pt-1">(...........................)</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
