import React, { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import PageHeader from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/**
 * Generic CRUD resource page.
 * props: title, subtitle, endpoint, columns[{key,label,render}], fields[{name,label,type,options,required,optionsFrom}],
 *        canWrite (bool), testId, searchKeys[]
 */
export default function CrudResource({
  title, subtitle, endpoint, columns, fields, canWrite = true, testId = "resource",
  searchKeys = [], defaultValues = {},
}) {
  const { t } = useI18n();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(defaultValues);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [dynamicOptions, setDynamicOptions] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(endpoint);
      setItems(Array.isArray(data) ? data : data.items || []);
    } catch (e) {
      toast.error(apiError(e.response?.data?.detail));
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => { load(); }, [load]);

  // load dynamic options for fields referencing other resources
  useEffect(() => {
    const dyn = fields.filter((f) => f.optionsFrom);
    if (!dyn.length) return;
    (async () => {
      const map = {};
      for (const f of dyn) {
        try {
          const { data } = await api.get(f.optionsFrom.endpoint);
          const list = Array.isArray(data) ? data : data.items || [];
          map[f.name] = list.map((x) => ({ value: x.id, label: x[f.optionsFrom.label] }));
        } catch { map[f.name] = []; }
      }
      setDynamicOptions(map);
    })();
  }, [fields]);

  const openAdd = () => { setEditing(null); setForm({ ...defaultValues }); setOpen(true); };
  const openEdit = (row) => { setEditing(row); setForm({ ...row }); setOpen(true); };

  const setField = (name, value) => setForm((f) => ({ ...f, [name]: value }));

  const submit = async () => {
    for (const f of fields) {
      if (f.required && (form[f.name] === undefined || form[f.name] === "" || form[f.name] === null)) {
        toast.error(`${f.label} is required`);
        return;
      }
    }
    setSaving(true);
    try {
      const payload = {};
      fields.forEach((f) => {
        let v = form[f.name];
        if (f.type === "number" && v !== undefined && v !== "" && v !== null) v = Number(v);
        payload[f.name] = v ?? (f.type === "switch" ? false : null);
      });
      if (editing) await api.put(`${endpoint}/${editing.id}`, payload);
      else await api.post(endpoint, payload);
      toast.success(t("save_success"));
      setOpen(false);
      load();
    } catch (e) {
      toast.error(apiError(e.response?.data?.detail));
    } finally {
      setSaving(false);
    }
  };

  const doDelete = async () => {
    try {
      await api.delete(`${endpoint}/${deleteId}`);
      toast.success(t("delete_success"));
      load();
    } catch (e) {
      toast.error(apiError(e.response?.data?.detail));
    } finally {
      setDeleteId(null);
    }
  };

  const filtered = query && searchKeys.length
    ? items.filter((it) => searchKeys.some((k) => String(it[k] || "").toLowerCase().includes(query.toLowerCase())))
    : items;

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={canWrite && (
          <Button data-testid={`${testId}-add-btn`} onClick={openAdd} className="gap-2">
            <Plus className="h-4 w-4" /> {t("add")}
          </Button>
        )}
      />

      {searchKeys.length > 0 && (
        <div className="relative mb-4 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            data-testid={`${testId}-search`}
            className="pl-9"
            placeholder={t("search")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((c) => <TableHead key={c.key}>{c.label}</TableHead>)}
                {canWrite && <TableHead className="text-right">{t("actions")}</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={columns.length + 1} className="text-center py-10 text-muted-foreground">{t("loading")}</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={columns.length + 1} className="text-center py-10 text-muted-foreground">{t("no_data")}</TableCell></TableRow>
              ) : filtered.map((row) => (
                <TableRow key={row.id} data-testid={`${testId}-row-${row.id}`}>
                  {columns.map((c) => (
                    <TableCell key={c.key}>
                      {c.render ? c.render(row) : c.badge ? <StatusBadge value={row[c.key]} /> : (row[c.key] ?? "-")}
                    </TableCell>
                  ))}
                  {canWrite && (
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button data-testid={`${testId}-edit-${row.id}`} variant="ghost" size="icon" onClick={() => openEdit(row)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button data-testid={`${testId}-delete-${row.id}`} variant="ghost" size="icon" onClick={() => setDeleteId(row.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto scrollbar-thin">
          <DialogHeader>
            <DialogTitle>{editing ? t("edit") : t("add")} {title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {fields.map((f) => {
              const opts = f.optionsFrom ? (dynamicOptions[f.name] || []) : (f.options || []);
              return (
                <div key={f.name} className="space-y-1.5">
                  <Label htmlFor={f.name}>{f.label}{f.required && <span className="text-destructive"> *</span>}</Label>
                  {f.type === "select" ? (
                    <Select value={form[f.name] ? String(form[f.name]) : ""} onValueChange={(v) => setField(f.name, v)}>
                      <SelectTrigger data-testid={`${testId}-field-${f.name}`}><SelectValue placeholder={`${f.label}...`} /></SelectTrigger>
                      <SelectContent>
                        {opts.map((o) => {
                          const val = typeof o === "string" ? o : o.value;
                          const lab = typeof o === "string" ? o : o.label;
                          return <SelectItem key={val} value={String(val)}>{lab}</SelectItem>;
                        })}
                      </SelectContent>
                    </Select>
                  ) : f.type === "switch" ? (
                    <div className="flex items-center gap-2 pt-1">
                      <Switch data-testid={`${testId}-field-${f.name}`} checked={!!form[f.name]} onCheckedChange={(v) => setField(f.name, v)} />
                      <span className="text-sm text-muted-foreground">{form[f.name] ? "Yes" : "No"}</span>
                    </div>
                  ) : f.type === "textarea" ? (
                    <Textarea data-testid={`${testId}-field-${f.name}`} value={form[f.name] || ""} onChange={(e) => setField(f.name, e.target.value)} />
                  ) : (
                    <Input
                      data-testid={`${testId}-field-${f.name}`}
                      type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
                      value={form[f.name] ?? ""}
                      onChange={(e) => setField(f.name, e.target.value)}
                    />
                  )}
                </div>
              );
            })}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>{t("cancel")}</Button>
            <Button data-testid={`${testId}-save-btn`} onClick={submit} disabled={saving}>{saving ? t("loading") : t("save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("delete")}</AlertDialogTitle>
            <AlertDialogDescription>{t("confirm_delete")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction data-testid={`${testId}-confirm-delete`} onClick={doDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">{t("delete")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
