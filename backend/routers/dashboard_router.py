"""Dashboards, search, audit logs, reports, settings."""
from fastapi import APIRouter, Depends, Query
from datetime import datetime, timezone
from core import db, clean, get_current_user, require_roles

router = APIRouter(prefix="/api", tags=["dashboard"])
admin_only = require_roles("admin")


def _today():
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


@router.get("/dashboard")
async def dashboard(user=Depends(get_current_user)):
    role = user["role"]
    today = _today()
    if role == "admin":
        total_students = await db.students.count_documents({"deleted_at": None})
        active = await db.students.count_documents({"deleted_at": None, "student_status": "active"})
        new_students = await db.students.count_documents({"deleted_at": None, "registration_type": "New Student"})
        transferred = await db.students.count_documents({"deleted_at": None, "student_status": "transferred"})
        graduated = await db.students.count_documents({"deleted_at": None, "student_status": "graduated"})
        teachers = await db.teachers.count_documents({"deleted_at": None})
        classes = await db.classes.count_documents({"deleted_at": None})
        pending = await db.attendance_requests.count_documents({"deleted_at": None, "status": "Pending"})
        att_today = await db.attendance.find({"date": today, "deleted_at": None}).to_list(3000)
        by_status = {}
        for a in att_today:
            by_status[a["status"]] = by_status.get(a["status"], 0) + 1
        # attendance by class chart
        classes_docs = await db.classes.find({"deleted_at": None}).to_list(100)
        class_counts = []
        for c in classes_docs:
            cnt = await db.students.count_documents({"deleted_at": None, "class_id": c["id"]})
            class_counts.append({"name": c["name"], "students": cnt})
        # gender split
        male = await db.students.count_documents({"deleted_at": None, "gender": "L"})
        female = await db.students.count_documents({"deleted_at": None, "gender": "P"})
        return {
            "role": role,
            "cards": {
                "total_students": total_students, "active_students": active,
                "new_students": new_students, "transferred_students": transferred,
                "graduated_students": graduated, "total_teachers": teachers,
                "total_classes": classes, "pending_requests": pending,
                "present_today": by_status.get("Present", 0),
            },
            "attendance_today": by_status,
            "class_distribution": class_counts,
            "gender": {"male": male, "female": female},
        }
    if role == "teacher":
        teacher = await db.teachers.find_one({"user_id": user["id"]})
        tid = teacher["id"] if teacher else None
        my_classes = await db.classes.find({"deleted_at": None, "homeroom_teacher_id": tid}).to_list(100)
        class_ids = [c["id"] for c in my_classes]
        my_students = await db.students.count_documents({"deleted_at": None, "class_id": {"$in": class_ids}})
        pending = await db.attendance_requests.count_documents({"deleted_at": None, "status": "Pending"})
        att_today = await db.attendance.count_documents({"date": today, "class_id": {"$in": class_ids}, "deleted_at": None})
        draft = await db.grades.count_documents({"deleted_at": None, "status": "Draft", "teacher_id": user["id"]})
        return {
            "role": role,
            "cards": {"my_classes": len(my_classes), "my_students": my_students,
                      "attendance_today": att_today, "pending_requests": pending,
                      "draft_grades": draft},
            "classes": [clean(c) for c in my_classes],
        }
    if role == "student":
        student = await db.students.find_one({"user_id": user["id"], "deleted_at": None})
        if not student:
            return {"role": role, "cards": {}, "student": None}
        student = clean(student)
        cls = await db.classes.find_one({"id": student.get("class_id")})
        att = await db.attendance.find({"student_id": student["id"], "deleted_at": None}).to_list(500)
        summary = {}
        for a in att:
            summary[a["status"]] = summary.get(a["status"], 0) + 1
        grades = await db.grades.count_documents({"student_id": student["id"], "deleted_at": None})
        grad = await db.graduations.find_one({"student_id": student["id"], "deleted_at": None})
        return {
            "role": role, "student": student,
            "class_name": cls["name"] if cls else None,
            "attendance_summary": summary,
            "cards": {"total_grades": grades, "graduation_status": grad["status"] if grad else "Not Graduated"},
        }
    if role == "parent":
        parent = await db.parents.find_one({"user_id": user["id"], "deleted_at": None})
        children = []
        if parent:
            links = await db.student_parents.find({"parent_id": parent["id"]}).to_list(50)
            for l in links:
                s = await db.students.find_one({"id": l["student_id"], "deleted_at": None})
                if s:
                    s = clean(s)
                    cls = await db.classes.find_one({"id": s.get("class_id")})
                    s["class_name"] = cls["name"] if cls else None
                    att = await db.attendance.find({"student_id": s["id"], "deleted_at": None}).to_list(500)
                    summary = {}
                    for a in att:
                        summary[a["status"]] = summary.get(a["status"], 0) + 1
                    s["attendance_summary"] = summary
                    children.append(s)
        pending = await db.attendance_requests.count_documents({"deleted_at": None, "status": "Pending", "parent_user_id": user["id"]})
        return {"role": role, "children": children, "cards": {"children_count": len(children), "pending_requests": pending}}
    return {"role": role, "cards": {}}


@router.get("/search")
async def global_search(q: str = Query(""), user=Depends(require_roles("admin", "teacher"))):
    if not q:
        return {"students": []}
    query = {"deleted_at": None, "$or": [
        {"full_name": {"$regex": q, "$options": "i"}},
        {"nis": {"$regex": q, "$options": "i"}},
        {"nisn": {"$regex": q, "$options": "i"}},
        {"nik": {"$regex": q, "$options": "i"}},
        {"student_number": {"$regex": q, "$options": "i"}},
    ]}
    docs = await db.students.find(query).limit(20).to_list(20)
    return {"students": [clean(d) for d in docs]}


@router.get("/audit-logs")
async def audit_logs(user=Depends(admin_only), limit: int = Query(200, le=1000)):
    docs = await db.audit_logs.find({}).sort("created_at", -1).limit(limit).to_list(limit)
    return [clean(d) for d in docs]


@router.get("/reports/summary")
async def reports_summary(user=Depends(require_roles("admin", "teacher"))):
    students = await db.students.find({"deleted_at": None}).to_list(5000)
    by_status, by_gender, by_reg = {}, {}, {}
    for s in students:
        by_status[s.get("student_status", "active")] = by_status.get(s.get("student_status", "active"), 0) + 1
        by_gender[s.get("gender", "-")] = by_gender.get(s.get("gender", "-"), 0) + 1
        by_reg[s.get("registration_type", "-")] = by_reg.get(s.get("registration_type", "-"), 0) + 1
    reqs = await db.attendance_requests.find({"deleted_at": None}).to_list(5000)
    req_status = {}
    for r in reqs:
        req_status[r["status"]] = req_status.get(r["status"], 0) + 1
    att = await db.attendance.find({"deleted_at": None}).to_list(10000)
    att_status = {}
    for a in att:
        att_status[a["status"]] = att_status.get(a["status"], 0) + 1
    return {"by_status": by_status, "by_gender": by_gender, "by_registration": by_reg,
            "request_status": req_status, "attendance_status": att_status,
            "total_students": len(students)}


@router.get("/settings")
async def get_settings(user=Depends(get_current_user)):
    s = await db.settings.find_one({"key": "school"})
    if not s:
        return {"school_name": "SD Negeri Harapan Bangsa",
                "school_address": "Jl. Pendidikan No. 1, Bandung, Jawa Barat",
                "principal": "Drs. Bambang Sutrisno, M.Pd.", "principal_nip": "196501011990031005",
                "npsn": "20200001", "phone": "(022) 1234567", "email": "info@harapanbangsa.sch.id"}
    return clean(s)


@router.put("/settings")
async def update_settings(payload: dict, user=Depends(admin_only)):
    payload["key"] = "school"
    await db.settings.update_one({"key": "school"}, {"$set": payload}, upsert=True)
    return payload
