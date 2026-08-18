"""Grades, report cards, graduation, diploma."""
from fastapi import APIRouter, Depends, HTTPException, Request
from core import (db, base_fields, clean, now_iso, get_current_user, require_roles, log_audit)
from models import GradeCreate, GraduationCreate, DiplomaCreate

router = APIRouter(prefix="/api", tags=["grades"])
staff = require_roles("admin", "teacher")
admin_only = require_roles("admin")


def _letter(score):
    if score is None:
        return None
    if score >= 90: return "A"
    if score >= 80: return "B"
    if score >= 70: return "C"
    if score >= 60: return "D"
    return "E"


# ---------------- Grades ----------------
@router.get("/grades")
async def list_grades(user=Depends(get_current_user), student_id: str = "", class_id: str = "",
                      semester_id: str = "", subject_id: str = ""):
    q = {"deleted_at": None}
    for k, v in [("student_id", student_id), ("class_id", class_id),
                 ("semester_id", semester_id), ("subject_id", subject_id)]:
        if v:
            q[k] = v
    docs = await db.grades.find(q).to_list(3000)
    out = []
    for g in docs:
        subj = await db.subjects.find_one({"id": g.get("subject_id")})
        s = await db.students.find_one({"id": g.get("student_id")})
        g["subject_name"] = subj["name"] if subj else None
        g["student_name"] = s["full_name"] if s else None
        out.append(clean(g))
    return out


@router.post("/grades")
async def create_grade(payload: GradeCreate, request: Request, user=Depends(staff)):
    data = payload.model_dump()
    if data.get("final_score") is None and (data.get("knowledge_score") is not None or data.get("skill_score") is not None):
        vals = [x for x in [data.get("knowledge_score"), data.get("skill_score")] if x is not None]
        data["final_score"] = round(sum(vals) / len(vals), 2) if vals else None
    if data.get("final_score") is not None and not data.get("grade"):
        data["grade"] = _letter(data["final_score"])
    existing = await db.grades.find_one({"student_id": data["student_id"], "subject_id": data["subject_id"],
                                         "semester_id": data["semester_id"], "deleted_at": None})
    if existing:
        if existing.get("status") == "Finalized" and user["role"] != "admin":
            raise HTTPException(403, "Finalized grade can only be modified by admin")
        await db.grades.update_one({"id": existing["id"]}, {"$set": {**data, "teacher_id": user["id"], "updated_at": now_iso()}})
        rec = await db.grades.find_one({"id": existing["id"]})
    else:
        doc = base_fields(); doc.update(data); doc["teacher_id"] = user["id"]
        await db.grades.insert_one(doc); rec = doc
    await log_audit(user, "save", "grades", rec["id"], None, data, request)
    return clean(rec)


@router.put("/grades/{gid}")
async def update_grade(gid: str, payload: GradeCreate, request: Request, user=Depends(staff)):
    existing = await db.grades.find_one({"id": gid, "deleted_at": None})
    if not existing:
        raise HTTPException(404, "Grade not found")
    if existing.get("status") == "Finalized" and user["role"] != "admin":
        raise HTTPException(403, "Finalized grade can only be modified by admin")
    data = payload.model_dump(); data["updated_at"] = now_iso()
    if data.get("final_score") is not None:
        data["grade"] = data.get("grade") or _letter(data["final_score"])
    await db.grades.update_one({"id": gid}, {"$set": data})
    await log_audit(user, "update", "grades", gid, None, data, request)
    return clean(await db.grades.find_one({"id": gid}))


@router.put("/grades/{gid}/finalize")
async def finalize_grade(gid: str, request: Request, user=Depends(staff)):
    g = await db.grades.find_one({"id": gid, "deleted_at": None})
    if not g:
        raise HTTPException(404, "Grade not found")
    await db.grades.update_one({"id": gid}, {"$set": {"status": "Finalized", "updated_at": now_iso()}})
    await log_audit(user, "finalize", "grades", gid, None, None, request)
    return {"message": "finalized"}


@router.delete("/grades/{gid}")
async def delete_grade(gid: str, user=Depends(staff)):
    await db.grades.update_one({"id": gid}, {"$set": {"deleted_at": now_iso()}})
    return {"message": "deleted"}


# ---------------- Report card transcript ----------------
@router.get("/report-card/{student_id}")
async def report_card(student_id: str, semester_id: str = "", user=Depends(get_current_user)):
    student = await db.students.find_one({"id": student_id, "deleted_at": None})
    if not student:
        raise HTTPException(404, "Student not found")
    q = {"student_id": student_id, "deleted_at": None}
    if semester_id:
        q["semester_id"] = semester_id
    grades = await db.grades.find(q).to_list(500)
    rows = []
    total = 0; count = 0
    for g in grades:
        subj = await db.subjects.find_one({"id": g.get("subject_id")})
        rows.append({"subject": subj["name"] if subj else "-", "subject_group": subj.get("subject_group") if subj else None,
                     "knowledge_score": g.get("knowledge_score"), "skill_score": g.get("skill_score"),
                     "final_score": g.get("final_score"), "grade": g.get("grade"),
                     "description": g.get("description"), "status": g.get("status")})
        if g.get("final_score") is not None:
            total += g["final_score"]; count += 1
    cls = await db.classes.find_one({"id": student.get("class_id")})
    return {
        "student": clean(student),
        "class_name": cls["name"] if cls else None,
        "school": {"name": "SD Negeri Harapan Bangsa", "address": "Jl. Pendidikan No. 1, Bandung, Jawa Barat"},
        "rows": rows,
        "total_score": round(total, 2),
        "average_score": round(total / count, 2) if count else 0,
    }


# ---------------- Graduation ----------------
@router.get("/graduations")
async def list_graduations(user=Depends(staff)):
    docs = await db.graduations.find({"deleted_at": None}).sort("created_at", -1).to_list(2000)
    for d in docs:
        s = await db.students.find_one({"id": d.get("student_id")})
        d["student_name"] = s["full_name"] if s else None
    return [clean(d) for d in docs]


@router.post("/graduations")
async def create_graduation(payload: GraduationCreate, request: Request, user=Depends(admin_only)):
    doc = base_fields(); doc.update(payload.model_dump())
    await db.graduations.insert_one(doc)
    if payload.status == "Passed":
        await db.students.update_one({"id": payload.student_id},
                                     {"$set": {"student_status": "graduated", "updated_at": now_iso()}})
    await log_audit(user, "create", "graduations", doc["id"], None, payload.model_dump(), request)
    return clean(doc)


# ---------------- Diploma ----------------
@router.get("/diplomas")
async def list_diplomas(user=Depends(staff)):
    docs = await db.diplomas.find({"deleted_at": None}).sort("created_at", -1).to_list(2000)
    for d in docs:
        s = await db.students.find_one({"id": d.get("student_id")})
        d["student_name"] = s["full_name"] if s else None
    return [clean(d) for d in docs]


@router.post("/diplomas")
async def create_diploma(payload: DiplomaCreate, request: Request, user=Depends(admin_only)):
    doc = base_fields(); doc.update(payload.model_dump())
    await db.diplomas.insert_one(doc)
    await log_audit(user, "create", "diplomas", doc["id"], None, payload.model_dump(), request)
    return clean(doc)


@router.get("/diplomas/{student_id}/transcript")
async def diploma_transcript(student_id: str, user=Depends(get_current_user)):
    student = await db.students.find_one({"id": student_id, "deleted_at": None})
    if not student:
        raise HTTPException(404, "Student not found")
    diploma = await db.diplomas.find_one({"student_id": student_id, "deleted_at": None})
    grad = await db.graduations.find_one({"student_id": student_id, "deleted_at": None})
    grades = await db.grades.find({"student_id": student_id, "deleted_at": None}).to_list(500)
    agg = {}
    for g in grades:
        subj = await db.subjects.find_one({"id": g.get("subject_id")})
        name = subj["name"] if subj else "-"
        agg.setdefault(name, []).append(g.get("final_score") or 0)
    rows = [{"subject": k, "score": round(sum(v) / len(v), 2)} for k, v in agg.items()]
    total = sum(r["score"] for r in rows)
    parents_links = await db.student_parents.find({"student_id": student_id}).to_list(10)
    parent_name = None
    for l in parents_links:
        p = await db.parents.find_one({"id": l["parent_id"]})
        if p and l.get("relationship") in ("father", "guardian"):
            parent_name = p["full_name"]; break
    return {
        "student": clean(student),
        "parent_name": parent_name,
        "diploma": clean(diploma) if diploma else None,
        "graduation": clean(grad) if grad else None,
        "school": {"name": "SD Negeri Harapan Bangsa", "address": "Jl. Pendidikan No. 1, Bandung, Jawa Barat"},
        "rows": rows,
        "total_score": round(total, 2),
        "average_score": round(total / len(rows), 2) if rows else 0,
    }
