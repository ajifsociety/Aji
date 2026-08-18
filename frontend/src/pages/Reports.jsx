import React, { useEffect, useState } from "react";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import api from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import PageHeader from "@/components/common/PageHeader";
import StatCard from "@/components/common/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const COLORS = ["hsl(153 60% 30%)", "hsl(217 60% 45%)", "hsl(43 74% 55%)", "hsl(0 72% 55%)", "hsl(262 52% 55%)"];
const toArr = (obj) => Object.entries(obj || {}).map(([name, value]) => ({ name, value }));

export default function Reports() {
  const { t } = useI18n();
  const [data, setData] = useState(null);
  useEffect(() => { api.get("/reports/summary").then((r) => setData(r.data)).catch(() => {}); }, []);
  if (!data) return <p className="text-muted-foreground">{t("loading")}</p>;

  const status = toArr(data.by_status);
  const gender = toArr(data.by_gender).map((g) => ({ name: g.name === "L" ? "Male" : g.name === "P" ? "Female" : g.name, value: g.value }));
  const attendance = toArr(data.attendance_status);
  const requests = toArr(data.request_status);

  return (
    <div>
      <PageHeader title={t("reports")} subtitle="Statistik & Laporan" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard label={t("total_students")} value={data.total_students} icon="GraduationCap" tone="primary" />
        <StatCard label={t("graduated_students")} value={data.by_status?.graduated || 0} icon="Award" tone="purple" />
        <StatCard label={t("transferred_students")} value={data.by_status?.transferred || 0} icon="ArrowRightLeft" tone="secondary" />
        <StatCard label={t("pending_requests")} value={data.request_status?.Pending || 0} icon="MailQuestion" tone="amber" />
      </div>
      <div className="grid lg:grid-cols-2 gap-6">
        <Card><CardHeader className="pb-2"><CardTitle className="text-base">Attendance Distribution</CardTitle></CardHeader>
          <CardContent className="h-72"><ResponsiveContainer width="100%" height="100%">
            <BarChart data={attendance}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" fontSize={12} /><YAxis fontSize={12} /><Tooltip /><Bar dataKey="value" fill="hsl(153 60% 30%)" radius={[6, 6, 0, 0]} /></BarChart>
          </ResponsiveContainer></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-base">Students by Gender</CardTitle></CardHeader>
          <CardContent className="h-72"><ResponsiveContainer width="100%" height="100%">
            <PieChart><Pie data={gender} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>{gender.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /></PieChart>
          </ResponsiveContainer></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-base">Students by Status</CardTitle></CardHeader>
          <CardContent className="h-72"><ResponsiveContainer width="100%" height="100%">
            <BarChart data={status}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" fontSize={12} /><YAxis fontSize={12} /><Tooltip /><Bar dataKey="value" fill="hsl(217 60% 45%)" radius={[6, 6, 0, 0]} /></BarChart>
          </ResponsiveContainer></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-base">Parent Requests</CardTitle></CardHeader>
          <CardContent className="h-72"><ResponsiveContainer width="100%" height="100%">
            <PieChart><Pie data={requests} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label>{requests.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /></PieChart>
          </ResponsiveContainer></CardContent></Card>
      </div>
    </div>
  );
}
