import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Save } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import PageHeader from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function Settings() {
  const { t } = useI18n();
  const [form, setForm] = useState({});
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  useEffect(() => { api.get("/settings").then((r) => setForm(r.data)).catch(() => {}); }, []);

  const save = async () => {
    try { await api.put("/settings", form); toast.success(t("save_success")); }
    catch (e) { toast.error(apiError(e.response?.data?.detail)); }
  };

  const fields = [
    ["school_name", "School Name"], ["school_address", "School Address"], ["npsn", "NPSN"],
    ["principal", "Principal"], ["principal_nip", "Principal NIP"], ["phone", "Phone"], ["email", "Email"],
  ];

  return (
    <div className="max-w-2xl">
      <PageHeader title={t("settings")} subtitle="Pengaturan Sekolah" />
      <Card>
        <CardHeader><CardTitle>School Information</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {fields.map(([k, label]) => (
            <div key={k} className="space-y-1.5"><Label>{label}</Label>
              <Input data-testid={`setting-${k}`} value={form[k] || ""} onChange={(e) => set(k, e.target.value)} /></div>
          ))}
          <Button onClick={save} className="gap-2" data-testid="settings-save"><Save className="h-4 w-4" />{t("save")}</Button>
        </CardContent>
      </Card>
    </div>
  );
}
