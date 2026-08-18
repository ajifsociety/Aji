import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Send } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { REQUEST_TYPE } from "@/lib/options";
import PageHeader from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function SubmitRequest() {
  const { t } = useI18n();
  const [children, setChildren] = useState([]);
  const [form, setForm] = useState({ request_type: "Permission" });
  const [saving, setSaving] = useState(false);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    api.get("/dashboard").then((r) => setChildren(r.data.children || [])).catch(() => {});
  }, []);

  const submit = async () => {
    if (!form.student_id || !form.date || !form.request_type) { toast.error("Student, date and type are required"); return; }
    setSaving(true);
    try {
      await api.post("/attendance/requests", form);
      toast.success("Request submitted. Waiting for approval.");
      setForm({ request_type: "Permission" });
    } catch (e) { toast.error(apiError(e.response?.data?.detail)); }
    finally { setSaving(false); }
  };

  const typeInfo = {
    Permission: "Izin — planned leave (family event, etc.)",
    Sick: "Sakit — illness; attach doctor's note if available",
    Absent: "Alpha — unexcused absence notification (different from Permission & Sick)",
  };

  return (
    <div className="max-w-2xl">
      <PageHeader title={t("submit_request")} subtitle="Ajukan izin / sakit / ketidakhadiran" />
      <Card>
        <CardHeader><CardTitle>Attendance Request Form</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5"><Label>Student *</Label>
              <Select value={form.student_id || ""} onValueChange={(v) => set("student_id", v)}>
                <SelectTrigger data-testid="req-student"><SelectValue placeholder="Select child" /></SelectTrigger>
                <SelectContent>{children.map((c) => <SelectItem key={c.id} value={c.id}>{c.full_name} ({c.class_name || "-"})</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Request Type *</Label>
              <Select value={form.request_type} onValueChange={(v) => set("request_type", v)}>
                <SelectTrigger data-testid="req-type"><SelectValue /></SelectTrigger>
                <SelectContent>{REQUEST_TYPE.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <p className="text-sm text-muted-foreground bg-accent rounded-lg p-3">{typeInfo[form.request_type]}</p>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="space-y-1.5"><Label>Date *</Label><Input data-testid="req-date" type="date" value={form.date || ""} onChange={(e) => set("date", e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Start Date</Label><Input type="date" value={form.start_date || ""} onChange={(e) => set("start_date", e.target.value)} /></div>
            <div className="space-y-1.5"><Label>End Date</Label><Input type="date" value={form.end_date || ""} onChange={(e) => set("end_date", e.target.value)} /></div>
          </div>
          <div className="space-y-1.5"><Label>Reason</Label><Input value={form.reason || ""} onChange={(e) => set("reason", e.target.value)} placeholder="e.g. Family event / Demam" /></div>
          <div className="space-y-1.5"><Label>Description</Label><Textarea data-testid="req-description" value={form.description || ""} onChange={(e) => set("description", e.target.value)} /></div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5"><Label>Parent Contact</Label><Input value={form.parent_contact || ""} onChange={(e) => set("parent_contact", e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Supporting Document URL</Label><Input value={form.document_url || ""} onChange={(e) => set("document_url", e.target.value)} placeholder="Optional link" /></div>
          </div>
          <Button data-testid="req-submit" onClick={submit} disabled={saving} className="gap-2"><Send className="h-4 w-4" />{saving ? t("loading") : t("submit_request")}</Button>
        </CardContent>
      </Card>
    </div>
  );
}
