# School Student Management System (EduManage) — PRD

## Original Problem
Production-ready Web-Based School Student Management System (Indonesian Dapodik standard, bilingual ID/EN) covering the full student lifecycle: admission, personal data, parents/guardians, class history, attendance, transfers, report cards, graduation, diploma/transcript. Four roles: Administrator, Teacher, Student, Parent.

## Stack (user-approved)
React + FastAPI + MongoDB. JWT custom auth via httpOnly cookies (SameSite=None, Secure). Bilingual UI (Bahasa Indonesia + English). Design: deep emerald/slate-blue, Outfit + Manrope fonts.

## Architecture
- Backend `/app/backend`: server.py (startup seed + indexes), core.py (auth/deps/audit), models.py, routers/ (auth, students, academics, people, attendance, grades, dashboard), seed.py.
- Frontend `/app/frontend/src`: App.js (routes), context/AuthContext, lib/i18n (ID/EN), lib/options (Dapodik options + role nav), components/layout (Sidebar/Topbar/DashboardLayout), components/common (CrudResource, StatCard, StatusBadge, PageHeader), pages/*.
- Collections: users, students, parents, student_parents, teachers, academic_years, semesters, classes, student_class_history, subjects, grades, attendance, attendance_requests, student_transfers, graduations, diplomas, notifications, audit_logs, settings, login_attempts. Soft-delete via deleted_at; historical data preserved.

## Roles
admin (full), teacher (academic/classroom), student (read portal + limited), parent (portal + attendance requests). RBAC enforced by require_roles + data scoping.

## Implemented (2026-08-18) — Phase 1 & 2 + core of later phases
- Auth: login/logout/me/refresh, bcrypt, JWT cookies, brute-force lockout (X-Forwarded-For aware, 5/15min), admin+demo seeding.
- 4 role dashboards with stat cards + Recharts.
- Student management: full Dapodik registration form (tabs: Identity/Address/Living+Periodic/Parents/Registration), search+filters, profile with parents/class-history/attendance/grades tabs, soft delete, inline parent creation, class-history on class change.
- Academics CRUD: academic years (single active), semesters, classes (homeroom+counts), subjects.
- People CRUD: teachers, parents (children linking), users (accounts + optional login for teacher/student/parent).
- Attendance: bulk daily recording per class (dedupe by student+date).
- Parent attendance request workflow: submit (Permission/Sick/Absent, dup guard) -> admin/teacher approve (creates official attendance + notifies) / reject with reason (notifies). Parent My Requests view.
- Grades: input knowledge+skill (auto final+letter), Draft->Finalize, teacher lockout on finalized (admin override).
- Report card transcript (view/print), diploma transcript (view/print), graduation (sets graduated status).
- Reports summary charts, audit logs, notifications (badge + read), school settings.
- Bilingual toggle. Seed: 6 classes (1A-6A), 6 teachers, 36 students, parents (demo parent has 3 children), attendance (6 days), grades, 1 pending request.

## Test status
Testing agent iteration_1: backend 37/38 (brute-force since fixed -> now passing), frontend all 4 role flows pass. Regression suite: /app/backend/tests/backend_test.py.

## Backlog / Next
- P1: Document/file upload (birth cert, KIP, medical, transfer letter) via object storage; Excel import/export; PDF generation server-side.
- P1: Student transfers UI (backend endpoints exist); student promotion (bulk next-class) UI.
- P2: WhatsApp/email notification channel; attendance charts (weekly/monthly trends); parent multi-child request selector polish; pagination on all list endpoints.
- P2: update_grade PUT auto-recompute final_score parity; settings Pydantic model.

## Update (2026-08-18) — Feature batch 2 (all tested 100%)
- **Document Uploads**: Emergent object storage (backend/storage.py). Admin uploads student docs (Birth Certificate, KIP/PIP, Medical, Transfer Letter, etc.) via Documents tab in student profile; validate type (pdf/jpg/png/webp) + 5MB; all roles view/download, admin delete. Endpoints: POST/GET /api/students/{id}/documents, GET /api/documents/{id}/download, DELETE /api/documents/{id}.
- **Student Promotion**: POST /api/promotion (admin) — bulk move active students from one class to another (promote) or mark graduated (graduate); closes old class-history (completed) and opens new (active); preserves all history. UI: Promotion page with promote/graduate tabs + confirm dialogs.
- **PDF & Excel**: reportlab report-card PDF (/api/report-card/{id}/pdf) & diploma transcript PDF (/api/diplomas/{id}/transcript/pdf); openpyxl student list Excel (/api/students/export/excel with filters). Download buttons on Report Card, Diploma, and Students pages.
- **Attendance Trends**: GET /api/attendance/trends (daily/weekly/monthly aggregation, optional class filter, days clamped 1-365). UI: AttendanceTrends page with area/bar charts + stat totals, admin & teacher nav.
- Hardening: days clamp on trends, 404 on missing document delete, promotion rejects same source/target class.
