import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import api from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/context/AuthContext";
import PageHeader from "@/components/common/PageHeader";
import StatCard from "@/components/common/StatCard";
import StatusBadge from "@/components/common/StatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const COLORS = ["hsl(153 60% 30%)", "hsl(217 60% 45%)", "hsl(43 74% 55%)", "hsl(0 72% 55%)", "hsl(262 52% 55%)"];

function ChartCard({ title, children, className = "" }) {
  return (
    <Card className={className}>
      <CardHeader className="pb-2"><CardTitle className="text-base">{title}</CardTitle></CardHeader>
      <CardContent className="h-64">{children}</CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { t } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/dashboard").then((r) => setData(r.data)).catch(() => setData({ cards: {} }));
  }, []);

  if (!data) return <p className="text-muted-foreground">{t("loading")}</p>;

  const role = user.role;

  if (role === "admin") {
    const c = data.cards || {};
    const attPie = Object.entries(data.attendance_today || {}).map(([k, v]) => ({ name: k, value: v }));
    const classBar = data.class_distribution || [];
    return (
      <div>
        <PageHeader title={t("dashboard")} subtitle="Administrator overview" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
          <StatCard testId="stat-total-students" label={t("total_students")} value={c.total_students} icon="GraduationCap" tone="primary" />
          <StatCard testId="stat-active-students" label={t("active_students")} value={c.active_students} icon="UserCheck" tone="emerald" />
          <StatCard testId="stat-new-students" label={t("new_students")} value={c.new_students} icon="UserPlus" tone="secondary" />
          <StatCard testId="stat-graduated" label={t("graduated_students")} value={c.graduated_students} icon="Award" tone="purple" />
          <StatCard testId="stat-teachers" label={t("total_teachers")} value={c.total_teachers} icon="Users" tone="secondary" />
          <StatCard testId="stat-classes" label={t("total_classes")} value={c.total_classes} icon="School" tone="primary" />
          <StatCard testId="stat-present-today" label={t("present_today")} value={c.present_today} icon="ClipboardCheck" tone="emerald" />
          <StatCard testId="stat-pending" label={t("pending_requests")} value={c.pending_requests} icon="MailQuestion" tone="amber" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <ChartCard title="Students by Class" className="lg:col-span-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classBar}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(214 32% 91%)" />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="students" fill="hsl(153 60% 30%)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
          <ChartCard title="Attendance Today">
            {attPie.length === 0 ? <p className="text-muted-foreground text-sm">{t("no_data")}</p> : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={attPie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                    {attPie.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </div>
      </div>
    );
  }

  if (role === "teacher") {
    const c = data.cards || {};
    return (
      <div>
        <PageHeader title={t("dashboard")} subtitle="Teacher overview" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
          <StatCard testId="stat-my-classes" label={t("my_classes")} value={c.my_classes} icon="School" tone="primary" />
          <StatCard testId="stat-my-students" label={t("students")} value={c.my_students} icon="GraduationCap" tone="secondary" />
          <StatCard testId="stat-att-today" label={t("present_today")} value={c.attendance_today} icon="ClipboardCheck" tone="emerald" />
          <StatCard testId="stat-pending" label={t("pending_requests")} value={c.pending_requests} icon="MailQuestion" tone="amber" />
          <StatCard testId="stat-draft" label={t("draft")} value={c.draft_grades} icon="ClipboardList" tone="purple" />
        </div>
        <Card>
          <CardHeader><CardTitle>{t("my_classes")}</CardTitle></CardHeader>
          <CardContent className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {(data.classes || []).map((cl) => (
              <div key={cl.id} className="rounded-lg border border-border p-4 flex items-center justify-between">
                <div><p className="font-semibold">{cl.name}</p><p className="text-sm text-muted-foreground">Grade {cl.grade_level}</p></div>
                <Button size="sm" variant="outline" onClick={() => navigate("/attendance")}>{t("record_attendance")}</Button>
              </div>
            ))}
            {(!data.classes || data.classes.length === 0) && <p className="text-muted-foreground">{t("no_data")}</p>}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (role === "student") {
    const s = data.student;
    const summary = data.attendance_summary || {};
    return (
      <div>
        <PageHeader title={t("dashboard")} subtitle={s ? s.full_name : ""} />
        {!s ? <p className="text-muted-foreground">No student profile linked.</p> : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <StatCard label={t("classes")} value={data.class_name || "-"} icon="School" tone="primary" />
              <StatCard label="NISN" value={s.nisn || "-"} icon="IdCard" tone="secondary" />
              <StatCard label={t("grades")} value={data.cards?.total_grades} icon="ClipboardList" tone="emerald" />
              <StatCard label={t("graduation")} value={data.cards?.graduation_status} icon="Award" tone="purple" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {["Present", "Permission", "Sick", "Absent", "Dispensation"].map((k) => (
                <Card key={k} className="p-4 text-center">
                  <p className="text-2xl font-bold font-display">{summary[k] || 0}</p>
                  <div className="mt-1 flex justify-center"><StatusBadge value={k} /></div>
                </Card>
              ))}
            </div>
            <div className="mt-6 flex gap-3">
              <Button onClick={() => navigate("/my-report-card")}>{t("report_card")}</Button>
              <Button variant="outline" onClick={() => navigate("/my-profile")}>{t("my_profile")}</Button>
            </div>
          </>
        )}
      </div>
    );
  }

  // parent
  const children = data.children || [];
  return (
    <div>
      <PageHeader title={t("dashboard")} subtitle={t("my_children")}
        actions={<Button data-testid="dash-submit-request" onClick={() => navigate("/submit-request")}>{t("submit_request")}</Button>} />
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
        <StatCard label={t("my_children")} value={data.cards?.children_count} icon="GraduationCap" tone="primary" />
        <StatCard label={t("pending_requests")} value={data.cards?.pending_requests} icon="MailQuestion" tone="amber" />
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {children.map((ch) => {
          const sm = ch.attendance_summary || {};
          return (
            <Card key={ch.id} className="p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                  {ch.full_name?.[0]}
                </div>
                <div>
                  <p className="font-semibold">{ch.full_name}</p>
                  <p className="text-sm text-muted-foreground">{ch.class_name || "-"}</p>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center">
                {["Present", "Sick", "Permission", "Absent"].map((k) => (
                  <div key={k}><p className="text-lg font-bold">{sm[k] || 0}</p><p className="text-[10px] text-muted-foreground">{k}</p></div>
                ))}
              </div>
            </Card>
          );
        })}
        {children.length === 0 && <p className="text-muted-foreground">{t("no_data")}</p>}
      </div>
    </div>
  );
}
