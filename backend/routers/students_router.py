"""Students: registration, profile, history, documents, transfers."""
from fastapi import APIRouter, Depends, HTTPException, Request, Query
from core import (db, base_fields, clean, now_iso, gen_id, get_current_user,
                  require_roles, hash_password, log_audit)
from models import StudentCreate, StudentUpdate

router = APIRouter(prefix="/api", tags=["students"])
admin_only = require_roles("admin")
staff = require_roles("admin", "teacher")


async def _enrich(s: dict) -> dict:
    if s.get("class_id"):
        c = await db.classes.find_one({"id": s["class_id"]})
        s["class_name"] = c["name"] if c else None
    if s.get("academic_year_id"):
        y = await db.academic_years.find_one({"id": s["academic_year_id"]})
        s["academic_year_name"] = y["name"] if y else None
    return s


async def _upsert_parent(data: dict, relationship: str, student_id: str):
    if not data or not data.get("full_name"):
        return
    doc = base_fields()
    doc.update({k: v for k, v in data.items() if v not in (None, "")})
    doc["full_name"] = data["full_name"]
    doc["relationship"] = relationship
    await db.parents.insert_one(doc)
    await db.student_parents.insert_one({**base_fields(), "student_id": student_id,
                                         "parent_id": doc["id"], "relationship": relationship})


@router.get("/students")
async def list_students(
    user=Depends(get_current_user),
    search: str = "", class_id: str = "", status: str = "", gender: str = "",
    academic_year_id: str = "", skip: int = 0, limit: int = Query(100, le=500),
):
    q = {"deleted_at": None}
    if class_id:
        q["class_id"] = class_id
    if status:
        q["student_status"] = status
    if gender:
        q["gender"] = gender
    if academic_year_id:
        q["academic_year_id"] = academic_year_id
    if search:
        q["$or"] = [
            {"full_name": {"$regex": search, "$options": "i"}},
            {"nis": {"$regex": search, "$options": "i"}},
            {"nisn": {"$regex": search, "$options": "i"}},
            {"nik": {"$regex": search, "$options": "i"}},
            {"student_number": {"$regex": search, "$options": "i"}},
        ]
    # role scoping
    if user["role"] == "student":
        q["user_id"] = user["id"]
    elif user["role"] == "parent":
        links = await db.student_parents.find({"parent_id": user.get("parent_id")}).to_list(100)
        ids = [l["student_id"] for l in links]
        q["id"] = {"$in": ids}
    total = await db.students.count_documents(q)
    docs = await db.students.find(q).sort("full_name", 1).skip(skip).limit(limit).to_list(limit)
    out = [await _enrich(clean(d)) for d in docs]
    return {"total": total, "items": out}


@router.get("/students/{sid}")
async def get_student(sid: str, user=Depends(get_current_user)):
    s = await db.students.find_one({"id": sid, "deleted_at": None})
    if not s:
        raise HTTPException(404, "Student not found")
    s = await _enrich(clean(s))
    links = await db.student_parents.find({"student_id": sid}).to_list(50)
    pids = [l["parent_id"] for l in links]
    parents = await db.parents.find({"id": {"$in": pids}, "deleted_at": None}).to_list(50)
    s["parents"] = [clean(p) for p in parents]
    return s


@router.post("/students")
async def create_student(payload: StudentCreate, request: Request, user=Depends(admin_only)):
    data = payload.model_dump()
    father = data.pop("father", None)
    mother = data.pop("mother", None)
    guardian = data.pop("guardian", None)
    create_account = data.pop("create_account", False)
    password = data.pop("password", None)
    if data.get("nisn") and await db.students.find_one({"nisn": data["nisn"], "deleted_at": None}):
        raise HTTPException(400, "NISN already exists")
    doc = base_fields(); doc.update(data)
    # account
    if create_account and data.get("email"):
        if await db.users.find_one({"email": data["email"].lower()}):
            raise HTTPException(400, "Email already used for an account")
        u = base_fields()
        u.update({"name": data["full_name"], "email": data["email"].lower(),
                  "password_hash": hash_password(password or "student123"),
                  "role": "student", "status": "active"})
        await db.users.insert_one(u)
        doc["user_id"] = u["id"]
    await db.students.insert_one(doc)
    # class history
    if doc.get("class_id"):
        await db.student_class_history.insert_one({
            **base_fields(), "student_id": doc["id"], "class_id": doc["class_id"],
            "academic_year_id": doc.get("academic_year_id"),
            "grade": doc.get("initial_class"), "start_date": doc.get("admission_date"),
            "status": "active",
        })
    await _upsert_parent(father, "father", doc["id"])
    await _upsert_parent(mother, "mother", doc["id"])
    await _upsert_parent(guardian, "guardian", doc["id"])
    await log_audit(user, "create", "students", doc["id"], None, {"full_name": doc["full_name"]}, request)
    return clean(doc)


@router.put("/students/{sid}")
async def update_student(sid: str, payload: StudentUpdate, request: Request, user=Depends(admin_only)):
    old = await db.students.find_one({"id": sid, "deleted_at": None})
    if not old:
        raise HTTPException(404, "Student not found")
    data = {k: v for k, v in payload.model_dump().items() if k not in ("father", "mother", "guardian", "create_account", "password")}
    data["updated_at"] = now_iso()
    # class change -> new history
    new_class = data.get("class_id")
    if new_class and new_class != old.get("class_id"):
        await db.student_class_history.update_many(
            {"student_id": sid, "status": "active"}, {"$set": {"status": "completed", "end_date": now_iso()}})
        await db.student_class_history.insert_one({
            **base_fields(), "student_id": sid, "class_id": new_class,
            "academic_year_id": data.get("academic_year_id") or old.get("academic_year_id"),
            "start_date": now_iso(), "status": "active"})
    await db.students.update_one({"id": sid}, {"$set": data})
    await log_audit(user, "update", "students", sid, None, data, request)
    return clean(await db.students.find_one({"id": sid}))


@router.delete("/students/{sid}")
async def delete_student(sid: str, request: Request, user=Depends(admin_only)):
    await db.students.update_one({"id": sid}, {"$set": {"deleted_at": now_iso(), "student_status": "inactive"}})
    await log_audit(user, "delete", "students", sid, None, None, request)
    return {"message": "Student archived (soft delete)"}


@router.get("/students/{sid}/history")
async def student_history(sid: str, user=Depends(get_current_user)):
    hist = await db.student_class_history.find({"student_id": sid, "deleted_at": None}).to_list(200)
    for h in hist:
        c = await db.classes.find_one({"id": h.get("class_id")})
        y = await db.academic_years.find_one({"id": h.get("academic_year_id")})
        h["class_name"] = c["name"] if c else None
        h["academic_year_name"] = y["name"] if y else None
    return [clean(h) for h in hist]


@router.get("/students/{sid}/attendance")
async def student_attendance(sid: str, user=Depends(get_current_user)):
    docs = await db.attendance.find({"student_id": sid, "deleted_at": None}).sort("date", -1).to_list(500)
    return [clean(d) for d in docs]


@router.get("/students/{sid}/grades")
async def student_grades(sid: str, user=Depends(get_current_user)):
    docs = await db.grades.find({"student_id": sid, "deleted_at": None}).to_list(500)
    for g in docs:
        subj = await db.subjects.find_one({"id": g.get("subject_id")})
        g["subject_name"] = subj["name"] if subj else None
    return [clean(d) for d in docs]


# ---------------- Transfers ----------------
@router.post("/transfers")
async def create_transfer(request: Request, payload: dict, user=Depends(admin_only)):
    doc = base_fields(); doc.update(payload)
    await db.student_transfers.insert_one(doc)
    if payload.get("student_id"):
        await db.students.update_one({"id": payload["student_id"]},
                                     {"$set": {"student_status": "transferred", "updated_at": now_iso()}})
    await log_audit(user, "create", "student_transfers", doc["id"], None, payload, request)
    return clean(doc)


@router.get("/transfers")
async def list_transfers(user=Depends(staff)):
    docs = await db.student_transfers.find({"deleted_at": None}).sort("created_at", -1).to_list(500)
    for t in docs:
        s = await db.students.find_one({"id": t.get("student_id")})
        t["student_name"] = s["full_name"] if s else None
    return [clean(d) for d in docs]



# ---------------- Promotion (year-end) ----------------
@router.post("/promotion")
async def promote_class(payload: dict, request: Request, user=Depends(admin_only)):
    from_class_id = payload.get("from_class_id")
    to_class_id = payload.get("to_class_id")
    academic_year_id = payload.get("academic_year_id")
    action = payload.get("action", "promote")  # promote | graduate
    if not from_class_id:
        raise HTTPException(400, "from_class_id is required")
    students = await db.students.find({"class_id": from_class_id, "deleted_at": None,
                                       "student_status": "active"}).to_list(1000)
    if not students:
        raise HTTPException(400, "No active students in the selected class")
    affected = 0
    for s in students:
        # close current active history
        await db.student_class_history.update_many(
            {"student_id": s["id"], "status": "active"},
            {"$set": {"status": "completed", "end_date": now_iso()}})
        if action == "graduate":
            await db.students.update_one({"id": s["id"]},
                                         {"$set": {"student_status": "graduated", "updated_at": now_iso()}})
            existing = await db.graduations.find_one({"student_id": s["id"], "deleted_at": None})
            if not existing:
                grad = base_fields()
                grad.update({"student_id": s["id"], "status": "Passed",
                             "graduation_date": now_iso()[:10],
                             "graduation_year": payload.get("graduation_year")})
                await db.graduations.insert_one(grad)
        else:
            if not to_class_id:
                raise HTTPException(400, "to_class_id is required for promotion")
            if to_class_id == from_class_id:
                raise HTTPException(400, "Target class must be different from the source class")
            await db.students.update_one({"id": s["id"]},
                                         {"$set": {"class_id": to_class_id,
                                                   "academic_year_id": academic_year_id or s.get("academic_year_id"),
                                                   "updated_at": now_iso()}})
            await db.student_class_history.insert_one({
                **base_fields(), "student_id": s["id"], "class_id": to_class_id,
                "academic_year_id": academic_year_id or s.get("academic_year_id"),
                "start_date": now_iso(), "status": "active"})
        affected += 1
    await log_audit(user, action, "promotion", from_class_id, None,
                    {"to_class_id": to_class_id, "count": affected}, request)
    return {"message": f"{action} completed", "affected": affected}
