import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { TrendingUp, ArrowRight, GraduationCap } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import PageHeader from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function Promotion() {
  const { t } = useI18n();
  const [classes, setClasses] = useState([]);
  const [years, setYears] = useState([]);
  const [fromClass, setFromClass] = useState("");
  const [toClass, setToClass] = useState("");
  const [yearId, setYearId] = useState("");
  const [gradClass, setGradClass] = useState("");
  const [gradYear, setGradYear] = useState("");
  const [running, setRunning] = useState(false);

  useEffect(() => {
    api.get("/classes").then((r) => setClasses(r.data));
    api.get("/academic-years").then((r) => setYears(r.data));
  }, []);

  const counts = (id) => classes.find((c) => c.id === id)?.student_count ?? 0;

  const runPromote = async () => {
    setRunning(true);
    try {
      const { data } = await api.post("/promotion", { from_class_id: fromClass, to_class_id: toClass, academic_year_id: yearId, action: "promote" });
      toast.success(`${data.affected} students promoted`);
      api.get("/classes").then((r) => setClasses(r.data));
    } catch (e) { toast.error(apiError(e.response?.data?.detail)); }
    finally { setRunning(false); }
  };

  const runGraduate = async () => {
    setRunning(true);
    try {
      const { data } = await api.post("/promotion", { from_class_id: gradClass, action: "graduate", graduation_year: gradYear });
      toast.success(`${data.affected} students graduated`);
      api.get("/classes").then((r) => setClasses(r.data));
    } catch (e) { toast.error(apiError(e.response?.data?.detail)); }
    finally { setRunning(false); }
  };

  return (
    <div className="max-w-2xl">
      <PageHeader title={t("promotion")} subtitle="Kenaikan kelas akhir tahun · riwayat tetap tersimpan" />
      <Tabs defaultValue="promote">
        <TabsList>
          <TabsTrigger value="promote" data-testid="tab-promote">{t("promote")}</TabsTrigger>
          <TabsTrigger value="graduate" data-testid="tab-graduate">{t("graduate")}</TabsTrigger>
        </TabsList>

        <TabsContent value="promote">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5 text-primary" />{t("promote")}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid sm:grid-cols-[1fr_auto_1fr] gap-4 items-end">
                <div className="space-y-1.5"><Label>{t("from_class")}</Label>
                  <Select value={fromClass} onValueChange={setFromClass}>
                    <SelectTrigger data-testid="promo-from"><SelectValue placeholder="Class" /></SelectTrigger>
                    <SelectContent>{classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name} ({c.student_count} students)</SelectItem>)}</SelectContent></Select></div>
                <ArrowRight className="h-5 w-5 text-muted-foreground mb-2 mx-auto hidden sm:block" />
                <div className="space-y-1.5"><Label>{t("to_class")}</Label>
                  <Select value={toClass} onValueChange={setToClass}>
                    <SelectTrigger data-testid="promo-to"><SelectValue placeholder="Class" /></SelectTrigger>
                    <SelectContent>{classes.filter((c) => c.id !== fromClass).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div>
              </div>
              <div className="space-y-1.5"><Label>Academic Year (target)</Label>
                <Select value={yearId} onValueChange={setYearId}>
                  <SelectTrigger><SelectValue placeholder="Keep current" /></SelectTrigger>
                  <SelectContent>{years.map((y) => <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>)}</SelectContent></Select></div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button disabled={!fromClass || !toClass || running} className="gap-2" data-testid="promo-run"><TrendingUp className="h-4 w-4" />{t("run")} — {counts(fromClass)} students</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader><AlertDialogTitle>Confirm Promotion</AlertDialogTitle>
                    <AlertDialogDescription>Move all {counts(fromClass)} active students from the selected class to the target class. Previous class history is preserved.</AlertDialogDescription></AlertDialogHeader>
                  <AlertDialogFooter><AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                    <AlertDialogAction onClick={runPromote} data-testid="promo-confirm">{t("run")}</AlertDialogAction></AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="graduate">
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><GraduationCap className="h-5 w-5 text-primary" />{t("graduate")}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5"><Label>Class</Label>
                <Select value={gradClass} onValueChange={setGradClass}>
                  <SelectTrigger data-testid="grad-class-select"><SelectValue placeholder="Class" /></SelectTrigger>
                  <SelectContent>{classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name} ({c.student_count} students)</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-1.5"><Label>Graduation Year</Label><Input value={gradYear} onChange={(e) => setGradYear(e.target.value)} placeholder="2027" /></div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button disabled={!gradClass || running} className="gap-2" data-testid="grad-run"><GraduationCap className="h-4 w-4" />{t("run")} — {counts(gradClass)} students</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader><AlertDialogTitle>Confirm Graduation</AlertDialogTitle>
                    <AlertDialogDescription>Mark all {counts(gradClass)} active students in this class as graduated and create graduation records. History is preserved.</AlertDialogDescription></AlertDialogHeader>
                  <AlertDialogFooter><AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
                    <AlertDialogAction onClick={runGraduate} data-testid="grad-confirm">{t("run")}</AlertDialogAction></AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
