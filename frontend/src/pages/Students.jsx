import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Plus, Search, Eye, Pencil, Trash2, Download } from "lucide-react";
import api, { API, apiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/context/AuthContext";
import PageHeader from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import {
  GENDER, RELIGION, CITIZENSHIP, SPECIAL_NEEDS, LIVING, TRANSPORT,
  REGISTRATION_TYPE, STUDENT_STATUS,
} from "@/lib/options";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const F = ({ label, children }) => (
  <div className="space-y-1.5"><Label className="text-xs">{label}</Label>{children}</div>
);

export default function Students() {
  const { t } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const canWrite = user.role === "admin";
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [fClass, setFClass] = useState("");
  const [fStatus, setFStatus] = useState("");
  const [fGender, setFGender] = useState("");
  const [classes, setClasses] = useState([]);
  const [years, setYears] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { search, class_id: fClass, status: fStatus, gender: fGender };
      const { data } = await api.get("/students", { params });
      setItems(data.items || []); setTotal(data.total || 0);
    } catch (e) { toast.error(apiError(e.response?.data?.detail)); }
    finally { setLoading(false); }
  }, [search, fClass, fStatus, fGender]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    api.get("/classes").then((r) => setClasses(r.data)).catch(() => {});
    api.get("/academic-years").then((r) => setYears(r.data)).catch(() => {});
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ gender: "L", citizenship: "WNI", religion: "Islam", special_needs: "None",
      registration_type: "New Student", student_status: "active", create_account: false,
      father: {}, mother: {} });
    setOpen(true);
  };
  const openEdit = (row) => { setEditing(row); setForm({ ...row, father: {}, mother: {} }); setOpen(true); };

  const submit = async () => {
    if (!form.full_name || !form.gender) { toast.error("Full name and gender are required"); return; }
    setSaving(true);
    try {
      if (editing) await api.put(`/students/${editing.id}`, form);
      else await api.post("/students", form);
      toast.success(t("save_success")); setOpen(false); load();
    } catch (e) { toast.error(apiError(e.response?.data?.detail)); }
    finally { setSaving(false); }
  };

  const doDelete = async () => {
    try { await api.delete(`/students/${deleteId}`); toast.success(t("delete_success")); load(); }
    catch (e) { toast.error(apiError(e.response?.data?.detail)); }
    finally { setDeleteId(null); }
  };

  return (
    <div>
      <PageHeader title={t("students")} subtitle={`${total} ${t("students").toLowerCase()}`}
        actions={<div className="flex gap-2">
          {(user.role === "admin" || user.role === "teacher") && (
            <Button variant="outline" className="gap-2" data-testid="students-export"
              onClick={() => window.open(`${API}/students/export/excel?search=${encodeURIComponent(search)}&class_id=${fClass}&status=${fStatus}&gender=${fGender}`, "_blank")}>
              <Download className="h-4 w-4" />{t("export_excel")}
            </Button>
          )}
          {canWrite && <Button data-testid="students-add-btn" onClick={openAdd} className="gap-2"><Plus className="h-4 w-4" />{t("add")}</Button>}
        </div>} />

      <div className="flex flex-wrap gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input data-testid="students-search" className="pl-9" placeholder="Name, NIS, NISN, NIK..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={fClass || "all"} onValueChange={(v) => setFClass(v === "all" ? "" : v)}>
          <SelectTrigger className="w-40" data-testid="filter-class"><SelectValue placeholder="Class" /></SelectTrigger>
          <SelectContent><SelectItem value="all">All Classes</SelectItem>{classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={fStatus || "all"} onValueChange={(v) => setFStatus(v === "all" ? "" : v)}>
          <SelectTrigger className="w-40" data-testid="filter-status"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent><SelectItem value="all">All Status</SelectItem>{STUDENT_STATUS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
        </Select>
        <Select value={fGender || "all"} onValueChange={(v) => setFGender(v === "all" ? "" : v)}>
          <SelectTrigger className="w-32" data-testid="filter-gender"><SelectValue placeholder="Gender" /></SelectTrigger>
          <SelectContent><SelectItem value="all">All</SelectItem>{GENDER.map((g) => <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Name</TableHead><TableHead>NIS / NISN</TableHead><TableHead>Class</TableHead>
              <TableHead>Gender</TableHead><TableHead>Status</TableHead><TableHead className="text-right">{t("actions")}</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {loading ? <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">{t("loading")}</TableCell></TableRow>
              : items.length === 0 ? <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">{t("no_data")}</TableCell></TableRow>
              : items.map((s) => (
                <TableRow key={s.id} data-testid={`student-row-${s.id}`}>
                  <TableCell className="font-medium">{s.full_name}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{s.nis || "-"} / {s.nisn || "-"}</TableCell>
                  <TableCell>{s.class_name || "-"}</TableCell>
                  <TableCell>{s.gender === "L" ? "Male" : s.gender === "P" ? "Female" : "-"}</TableCell>
                  <TableCell><StatusBadge value={s.student_status} /></TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button data-testid={`student-view-${s.id}`} variant="ghost" size="icon" onClick={() => navigate(`/students/${s.id}`)}><Eye className="h-4 w-4" /></Button>
                      {canWrite && <>
                        <Button data-testid={`student-edit-${s.id}`} variant="ghost" size="icon" onClick={() => openEdit(s)}><Pencil className="h-4 w-4" /></Button>
                        <Button data-testid={`student-delete-${s.id}`} variant="ghost" size="icon" onClick={() => setDeleteId(s.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                      </>}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl max-h-[88vh] overflow-hidden flex flex-col">
          <DialogHeader><DialogTitle>{editing ? t("edit") : t("add")} {t("students")}</DialogTitle></DialogHeader>
          <Tabs defaultValue="identity" className="flex-1 overflow-hidden flex flex-col">
            <TabsList className="flex-wrap h-auto justify-start">
              <TabsTrigger value="identity">Identity</TabsTrigger>
              <TabsTrigger value="address">Address</TabsTrigger>
              <TabsTrigger value="living">Living & Periodic</TabsTrigger>
              <TabsTrigger value="parents">Parents</TabsTrigger>
              <TabsTrigger value="registration">Registration</TabsTrigger>
            </TabsList>
            <div className="overflow-y-auto scrollbar-thin py-4 pr-1">
              <TabsContent value="identity" className="grid sm:grid-cols-2 gap-4 mt-0">
                <F label="Full Name *"><Input data-testid="sf-full_name" value={form.full_name || ""} onChange={(e) => set("full_name", e.target.value)} /></F>
                <F label="Gender *"><Select value={form.gender || ""} onValueChange={(v) => set("gender", v)}><SelectTrigger data-testid="sf-gender"><SelectValue /></SelectTrigger><SelectContent>{GENDER.map((g) => <SelectItem key={g.value} value={g.value}>{g.label}</SelectItem>)}</SelectContent></Select></F>
                <F label="NIS"><Input value={form.nis || ""} onChange={(e) => set("nis", e.target.value)} /></F>
                <F label="NISN"><Input value={form.nisn || ""} onChange={(e) => set("nisn", e.target.value)} /></F>
                <F label="NIK"><Input value={form.nik || ""} onChange={(e) => set("nik", e.target.value)} /></F>
                <F label="KK Number"><Input value={form.kk_number || ""} onChange={(e) => set("kk_number", e.target.value)} /></F>
                <F label="Birth Place"><Input value={form.birth_place || ""} onChange={(e) => set("birth_place", e.target.value)} /></F>
                <F label="Birth Date"><Input type="date" value={form.birth_date || ""} onChange={(e) => set("birth_date", e.target.value)} /></F>
                <F label="Religion"><Select value={form.religion || ""} onValueChange={(v) => set("religion", v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{RELIGION.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select></F>
                <F label="Citizenship"><Select value={form.citizenship || ""} onValueChange={(v) => set("citizenship", v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{CITIZENSHIP.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select></F>
                <F label="Special Needs"><Select value={form.special_needs || "None"} onValueChange={(v) => set("special_needs", v)}><SelectTrigger data-testid="sf-special_needs"><SelectValue /></SelectTrigger><SelectContent>{SPECIAL_NEEDS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select></F>
                <F label="Birth Certificate No."><Input value={form.birth_certificate_number || ""} onChange={(e) => set("birth_certificate_number", e.target.value)} /></F>
              </TabsContent>

              <TabsContent value="address" className="grid sm:grid-cols-2 gap-4 mt-0">
                <F label="Street Address"><Input value={form.street_address || ""} onChange={(e) => set("street_address", e.target.value)} /></F>
                <div className="grid grid-cols-2 gap-2"><F label="RT"><Input value={form.rt || ""} onChange={(e) => set("rt", e.target.value)} /></F><F label="RW"><Input value={form.rw || ""} onChange={(e) => set("rw", e.target.value)} /></F></div>
                <F label="Village"><Input value={form.village || ""} onChange={(e) => set("village", e.target.value)} /></F>
                <F label="District"><Input value={form.district || ""} onChange={(e) => set("district", e.target.value)} /></F>
                <F label="City"><Input value={form.city || ""} onChange={(e) => set("city", e.target.value)} /></F>
                <F label="Province"><Input value={form.province || ""} onChange={(e) => set("province", e.target.value)} /></F>
                <F label="Postal Code"><Input value={form.postal_code || ""} onChange={(e) => set("postal_code", e.target.value)} /></F>
                <div className="grid grid-cols-2 gap-2"><F label="Latitude"><Input value={form.latitude || ""} onChange={(e) => set("latitude", e.target.value)} /></F><F label="Longitude"><Input value={form.longitude || ""} onChange={(e) => set("longitude", e.target.value)} /></F></div>
              </TabsContent>

              <TabsContent value="living" className="grid sm:grid-cols-2 gap-4 mt-0">
                <F label="Living Arrangement"><Select value={form.living_arrangement || ""} onValueChange={(v) => set("living_arrangement", v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{LIVING.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select></F>
                <F label="Transportation"><Select value={form.transportation || ""} onValueChange={(v) => set("transportation", v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{TRANSPORT.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select></F>
                <F label="Child Order"><Input type="number" value={form.child_order || ""} onChange={(e) => set("child_order", e.target.value)} /></F>
                <F label="Siblings"><Input type="number" value={form.number_of_siblings || ""} onChange={(e) => set("number_of_siblings", e.target.value)} /></F>
                <F label="Phone"><Input value={form.phone || ""} onChange={(e) => set("phone", e.target.value)} /></F>
                <F label="Email"><Input value={form.email || ""} onChange={(e) => set("email", e.target.value)} /></F>
                <F label="Height (cm)"><Input type="number" value={form.height || ""} onChange={(e) => set("height", e.target.value)} /></F>
                <F label="Weight (kg)"><Input type="number" value={form.weight || ""} onChange={(e) => set("weight", e.target.value)} /></F>
                <F label="Head Circumference (cm)"><Input type="number" value={form.head_circumference || ""} onChange={(e) => set("head_circumference", e.target.value)} /></F>
                <F label="Distance to School (km)"><Input type="number" value={form.distance_to_school || ""} onChange={(e) => set("distance_to_school", e.target.value)} /></F>
                <F label="Has KIP"><div className="pt-1"><Switch checked={!!form.has_kip} onCheckedChange={(v) => set("has_kip", v)} /></div></F>
                <F label="KIP Number"><Input value={form.kip_number || ""} onChange={(e) => set("kip_number", e.target.value)} /></F>
              </TabsContent>

              <TabsContent value="parents" className="space-y-6 mt-0">
                {!editing ? <>
                  <div><p className="font-semibold mb-2 text-secondary">Father</p><div className="grid sm:grid-cols-2 gap-4">
                    <F label="Name"><Input data-testid="sf-father-name" value={form.father?.full_name || ""} onChange={(e) => set("father", { ...form.father, full_name: e.target.value })} /></F>
                    <F label="NIK"><Input value={form.father?.nik || ""} onChange={(e) => set("father", { ...form.father, nik: e.target.value })} /></F>
                    <F label="Occupation"><Input value={form.father?.occupation || ""} onChange={(e) => set("father", { ...form.father, occupation: e.target.value })} /></F>
                    <F label="Phone"><Input value={form.father?.phone || ""} onChange={(e) => set("father", { ...form.father, phone: e.target.value })} /></F>
                  </div></div>
                  <div><p className="font-semibold mb-2 text-secondary">Mother</p><div className="grid sm:grid-cols-2 gap-4">
                    <F label="Name"><Input value={form.mother?.full_name || ""} onChange={(e) => set("mother", { ...form.mother, full_name: e.target.value })} /></F>
                    <F label="NIK"><Input value={form.mother?.nik || ""} onChange={(e) => set("mother", { ...form.mother, nik: e.target.value })} /></F>
                    <F label="Occupation"><Input value={form.mother?.occupation || ""} onChange={(e) => set("mother", { ...form.mother, occupation: e.target.value })} /></F>
                    <F label="Phone"><Input value={form.mother?.phone || ""} onChange={(e) => set("mother", { ...form.mother, phone: e.target.value })} /></F>
                  </div></div>
                </> : <p className="text-sm text-muted-foreground">Edit parents from the Parents module.</p>}
              </TabsContent>

              <TabsContent value="registration" className="grid sm:grid-cols-2 gap-4 mt-0">
                <F label="Registration Type"><Select value={form.registration_type || ""} onValueChange={(v) => set("registration_type", v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{REGISTRATION_TYPE.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select></F>
                <F label="Student Number"><Input value={form.student_number || ""} onChange={(e) => set("student_number", e.target.value)} /></F>
                <F label="Admission Date"><Input type="date" value={form.admission_date || ""} onChange={(e) => set("admission_date", e.target.value)} /></F>
                <F label="Previous School"><Input value={form.previous_school || ""} onChange={(e) => set("previous_school", e.target.value)} /></F>
                <F label="Academic Year"><Select value={form.academic_year_id || ""} onValueChange={(v) => set("academic_year_id", v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{years.map((y) => <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>)}</SelectContent></Select></F>
                <F label="Class"><Select value={form.class_id || ""} onValueChange={(v) => set("class_id", v)}><SelectTrigger data-testid="sf-class"><SelectValue /></SelectTrigger><SelectContent>{classes.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></F>
                <F label="Student Status"><Select value={form.student_status || ""} onValueChange={(v) => set("student_status", v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{STUDENT_STATUS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></F>
                {!editing && <>
                  <F label="Create login account"><div className="pt-1"><Switch data-testid="sf-create-account" checked={!!form.create_account} onCheckedChange={(v) => set("create_account", v)} /></div></F>
                  {form.create_account && <F label="Password (default student123)"><Input value={form.password || ""} onChange={(e) => set("password", e.target.value)} /></F>}
                </>}
              </TabsContent>
            </div>
          </Tabs>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>{t("cancel")}</Button>
            <Button data-testid="students-save-btn" onClick={submit} disabled={saving}>{saving ? t("loading") : t("save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>{t("delete")}</AlertDialogTitle>
            <AlertDialogDescription>Student records are archived (soft delete), not permanently removed.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction data-testid="students-confirm-delete" onClick={doDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">{t("delete")}</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
