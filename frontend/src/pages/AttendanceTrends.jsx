import React, { useEffect, useState, useCallback } from "react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from "recharts";
import api from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import PageHeader from "@/components/common/PageHeader";
import StatCard from "@/components/common/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

const COLORS = { Present: "#1a7f4b", Permission: "#2563eb", Sick: "#ea580c", Absent: "#dc2626", Dispensation: "#0891b2" };

export default function AttendanceTrends() {
  const { t } = useI18n();
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState("");
  const [data, setData] = useState(null);

  const load = useCallback(async (cid) => {
    const { data } = await api.get("/attendance/trends", { params: { class_id: cid, days: 60 } });
    setData(data);
  }, []);

  useEffect(() => {
    api.get("/classes").then((r) => setClasses(r.data));
    load("");
  }, [load]);

  const onClass = (v) => { const cid = v === "all" ? "" : v; setClassId(cid); load(cid); };

  if (!data) return <p className="text-muted-foreground">{t("loading")}</p>;
  const statuses = data.statuses || [];

  return (
    <div>
      <PageHeader title={t("attendance_trends")} subtitle="Pola presensi mingguan & bulanan"
        actions={
          <Select value={classId || "all"} onValueChange={onClass}>
            <SelectTrigger className="w-48" data-testid="trend-class"><SelectValue placeholder="All Classes" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All Classes</SelectItem>{classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
          </Select>
        } />

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        {statuses.map((s) => (
          <StatCard key={s} label={s} value={data.totals?.[s] || 0} icon="ClipboardCheck"
            tone={s === "Present" ? "emerald" : s === "Absent" ? "red" : s === "Sick" ? "amber" : "secondary"} />
        ))}
      </div>

      <Tabs defaultValue="daily">
        <TabsList>
          <TabsTrigger value="daily" data-testid="trend-daily">{t("daily")}</TabsTrigger>
          <TabsTrigger value="weekly" data-testid="trend-weekly">{t("weekly")}</TabsTrigger>
          <TabsTrigger value="monthly" data-testid="trend-monthly">{t("monthly")}</TabsTrigger>
        </TabsList>

        <TabsContent value="daily">
          <Card><CardHeader className="pb-2"><CardTitle className="text-base">Daily Attendance (last 60 days)</CardTitle></CardHeader>
            <CardContent className="h-80"><ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.daily}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" fontSize={11} tickFormatter={(d) => d.slice(5)} minTickGap={20} />
                <YAxis fontSize={11} allowDecimals={false} /><Tooltip /><Legend />
                {statuses.map((s) => <Area key={s} type="monotone" dataKey={s} stackId="1" stroke={COLORS[s]} fill={COLORS[s]} fillOpacity={0.5} />)}
              </AreaChart>
            </ResponsiveContainer></CardContent></Card>
        </TabsContent>

        <TabsContent value="weekly">
          <Card><CardHeader className="pb-2"><CardTitle className="text-base">Weekly Attendance</CardTitle></CardHeader>
            <CardContent className="h-80"><ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.weekly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="week" fontSize={11} /><YAxis fontSize={11} allowDecimals={false} /><Tooltip /><Legend />
                {statuses.map((s) => <Bar key={s} dataKey={s} stackId="a" fill={COLORS[s]} />)}
              </BarChart>
            </ResponsiveContainer></CardContent></Card>
        </TabsContent>

        <TabsContent value="monthly">
          <Card><CardHeader className="pb-2"><CardTitle className="text-base">Monthly Attendance</CardTitle></CardHeader>
            <CardContent className="h-80"><ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" fontSize={11} /><YAxis fontSize={11} allowDecimals={false} /><Tooltip /><Legend />
                {statuses.map((s) => <Bar key={s} dataKey={s} stackId="a" fill={COLORS[s]} radius={[4, 4, 0, 0]} />)}
              </BarChart>
            </ResponsiveContainer></CardContent></Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
