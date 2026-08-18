"""Academics: academic years, semesters, classes, subjects."""
from fastapi import APIRouter, Depends, HTTPException, Request
from core import db, base_fields, clean, now_iso, NOT_DELETED, get_current_user, require_roles, log_audit
from models import AcademicYearCreate, SemesterCreate, ClassCreate, SubjectCreate

router = APIRouter(prefix="/api", tags=["academics"])

admin_only = require_roles("admin")


async def _list(coll, query=None):
    q = {"deleted_at": None}
    if query:
        q.update(query)
    docs = await db[coll].find(q).sort("created_at", -1).to_list(2000)
    return [clean(d) for d in docs]


# ---------------- Academic Years ----------------
@router.get("/academic-years")
async def list_years(user=Depends(get_current_user)):
    return await _list("academic_years")

@router.post("/academic-years")
async def create_year(payload: AcademicYearCreate, request: Request, user=Depends(admin_only)):
    doc = base_fields(); doc.update(payload.model_dump())
    if not doc.get("code"):
        doc["code"] = doc["name"].replace("/", "")
    if doc["status"] == "active":
        await db.academic_years.update_many({}, {"$set": {"status": "inactive"}})
    await db.academic_years.insert_one(doc)
    await log_audit(user, "create", "academic_years", doc["id"], None, payload.model_dump(), request)
    return clean(doc)

@router.put("/academic-years/{yid}")
async def update_year(yid: str, payload: AcademicYearCreate, request: Request, user=Depends(admin_only)):
    data = payload.model_dump(); data["updated_at"] = now_iso()
    if data["status"] == "active":
        await db.academic_years.update_many({}, {"$set": {"status": "inactive"}})
    res = await db.academic_years.update_one({"id": yid}, {"$set": data})
    if res.matched_count == 0:
        raise HTTPException(404, "Not found")
    await log_audit(user, "update", "academic_years", yid, None, data, request)
    return clean(await db.academic_years.find_one({"id": yid}))

@router.delete("/academic-years/{yid}")
async def delete_year(yid: str, request: Request, user=Depends(admin_only)):
    await db.academic_years.update_one({"id": yid}, {"$set": {"deleted_at": now_iso()}})
    await log_audit(user, "delete", "academic_years", yid, None, None, request)
    return {"message": "deleted"}


# ---------------- Semesters ----------------
@router.get("/semesters")
async def list_semesters(user=Depends(get_current_user)):
    return await _list("semesters")

@router.post("/semesters")
async def create_semester(payload: SemesterCreate, request: Request, user=Depends(admin_only)):
    doc = base_fields(); doc.update(payload.model_dump())
    if doc["status"] == "active":
        await db.semesters.update_many({}, {"$set": {"status": "inactive"}})
    await db.semesters.insert_one(doc)
    await log_audit(user, "create", "semesters", doc["id"], None, payload.model_dump(), request)
    return clean(doc)

@router.put("/semesters/{sid}")
async def update_semester(sid: str, payload: SemesterCreate, request: Request, user=Depends(admin_only)):
    data = payload.model_dump(); data["updated_at"] = now_iso()
    if data["status"] == "active":
        await db.semesters.update_many({}, {"$set": {"status": "inactive"}})
    await db.semesters.update_one({"id": sid}, {"$set": data})
    return clean(await db.semesters.find_one({"id": sid}))

@router.delete("/semesters/{sid}")
async def delete_semester(sid: str, request: Request, user=Depends(admin_only)):
    await db.semesters.update_one({"id": sid}, {"$set": {"deleted_at": now_iso()}})
    return {"message": "deleted"}


# ---------------- Classes ----------------
@router.get("/classes")
async def list_classes(user=Depends(get_current_user)):
    classes = await _list("classes")
    teachers = {t["id"]: t["full_name"] for t in await _list("teachers")}
    counts = {}
    for s in await db.students.find({"deleted_at": None}).to_list(5000):
        counts[s.get("class_id")] = counts.get(s.get("class_id"), 0) + 1
    for c in classes:
        c["homeroom_teacher_name"] = teachers.get(c.get("homeroom_teacher_id"))
        c["student_count"] = counts.get(c["id"], 0)
    return classes

@router.post("/classes")
async def create_class(payload: ClassCreate, request: Request, user=Depends(admin_only)):
    doc = base_fields(); doc.update(payload.model_dump())
    await db.classes.insert_one(doc)
    await log_audit(user, "create", "classes", doc["id"], None, payload.model_dump(), request)
    return clean(doc)

@router.put("/classes/{cid}")
async def update_class(cid: str, payload: ClassCreate, request: Request, user=Depends(admin_only)):
    data = payload.model_dump(); data["updated_at"] = now_iso()
    await db.classes.update_one({"id": cid}, {"$set": data})
    return clean(await db.classes.find_one({"id": cid}))

@router.delete("/classes/{cid}")
async def delete_class(cid: str, request: Request, user=Depends(admin_only)):
    await db.classes.update_one({"id": cid}, {"$set": {"deleted_at": now_iso()}})
    return {"message": "deleted"}


# ---------------- Subjects ----------------
@router.get("/subjects")
async def list_subjects(user=Depends(get_current_user)):
    return await _list("subjects")

@router.post("/subjects")
async def create_subject(payload: SubjectCreate, request: Request, user=Depends(admin_only)):
    doc = base_fields(); doc.update(payload.model_dump())
    await db.subjects.insert_one(doc)
    await log_audit(user, "create", "subjects", doc["id"], None, payload.model_dump(), request)
    return clean(doc)

@router.put("/subjects/{sid}")
async def update_subject(sid: str, payload: SubjectCreate, request: Request, user=Depends(admin_only)):
    data = payload.model_dump(); data["updated_at"] = now_iso()
    await db.subjects.update_one({"id": sid}, {"$set": data})
    return clean(await db.subjects.find_one({"id": sid}))

@router.delete("/subjects/{sid}")
async def delete_subject(sid: str, request: Request, user=Depends(admin_only)):
    await db.subjects.update_one({"id": sid}, {"$set": {"deleted_at": now_iso()}})
    return {"message": "deleted"}
