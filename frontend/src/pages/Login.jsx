import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { GraduationCap, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useI18n } from "@/lib/i18n";
import { apiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const DEMO = [
  { role: "Admin", email: "admin@school.id", password: "admin123" },
  { role: "Teacher", email: "teacher@school.id", password: "teacher123" },
  { role: "Student", email: "student@school.id", password: "student123" },
  { role: "Parent", email: "parent@school.id", password: "parent123" },
];

export default function Login() {
  const { login } = useAuth();
  const { t, lang, toggle } = useI18n();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e?.preventDefault();
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate("/");
    } catch (err) {
      toast.error(apiError(err.response?.data?.detail) || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const quick = (d) => { setEmail(d.email); setPassword(d.password); };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      {/* Left brand panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-primary text-primary-foreground relative overflow-hidden">
        <div className="relative z-10 flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-white flex items-center justify-center overflow-hidden">
            <img src="/logo.png" alt="tasB" className="h-9 w-9 object-contain" />
          </div>
          <div>
            <p className="font-display font-bold text-xl">tasB</p>
            <p className="text-sm text-white/70">School Student Management</p>
          </div>
        </div>
        <div className="relative z-10">
          <h2 className="text-4xl font-display font-bold leading-tight tracking-tight">
            Manage the entire student lifecycle in one place.
          </h2>
          <p className="mt-4 text-white/80 max-w-md">
            Admissions, attendance, report cards, graduation & diplomas — for administrators,
            teachers, students and parents.
          </p>
        </div>
        <img
          src="https://images.unsplash.com/photo-1760111085279-6c4b6d831acc?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200"
          alt="campus"
          className="absolute bottom-0 right-0 w-2/3 opacity-20 object-cover"
        />
      </div>

      {/* Right form */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="flex items-center justify-between mb-8 lg:hidden">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-lg flex items-center justify-center overflow-hidden">
                <img src="/logo.png" alt="tasB" className="h-9 w-9 object-contain" />
              </div>
              <span className="font-display font-bold text-lg">tasB</span>
            </div>
          </div>

          <div className="flex items-center justify-between mb-2">
            <h1 className="text-3xl font-display font-bold tracking-tight">{t("welcome_back")}</h1>
            <Button variant="outline" size="sm" onClick={toggle} data-testid="login-lang-toggle">{lang.toUpperCase()}</Button>
          </div>
          <p className="text-muted-foreground mb-8">{t("login_subtitle")}</p>

          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">{t("email")}</Label>
              <Input id="email" data-testid="login-email" type="email" value={email}
                     onChange={(e) => setEmail(e.target.value)} placeholder="you@school.id" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">{t("password")}</Label>
              <Input id="password" data-testid="login-password" type="password" value={password}
                     onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
            </div>
            <Button type="submit" data-testid="login-submit" className="w-full h-11 text-base" disabled={loading}>
              {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />{t("signing_in")}</> : t("login")}
            </Button>
          </form>

          <div className="mt-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">Demo accounts</p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO.map((d) => (
                <button
                  key={d.role}
                  type="button"
                  data-testid={`demo-${d.role.toLowerCase()}`}
                  onClick={() => quick(d)}
                  className="text-left rounded-lg border border-border bg-card px-3 py-2 hover:border-primary hover:bg-accent transition-colors"
                >
                  <p className="text-sm font-semibold">{d.role}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{d.email}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
