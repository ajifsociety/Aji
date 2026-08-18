"""People: teachers, parents, users."""
from fastapi import APIRouter, Depends, HTTPException, Request
from core import (db, base_fields, clean, now_iso, get_current_user, require_roles,
                  hash_password, log_audit)
from models import TeacherCreate, ParentCreate, UserCreate, UserUpdate

router = APIRouter(prefix="/api", tags=["people"])
admin_only = require_roles("admin")


# ---------------- Teachers ----------------
@router.get("/teachers")
async def list_teachers(user=Depends(get_current_user)):
    docs = await db.teachers.find({"deleted_at": None}).sort("full_name", 1).to_list(1000)
    return [clean(d) for d in docs]

@router.post("/teachers")
async def create_teacher(payload: TeacherCreate, request: Request, user=Depends(admin_only)):
    data = payload.model_dump()
    create_account = data.pop("create_account", False)
    password = data.pop("password", None)
    doc = base_fields(); doc.update(data)
    if create_account and data.get("email"):
        if await db.users.find_one({"email": data["email"].lower()}):
            raise HTTPException(400, "Email already used")
        u = base_fields()
        u.update({"name": data["full_name"], "email": data["email"].lower(),
                  "password_hash": hash_password(password or "teacher123"),
                  "role": "teacher", "status": "active", "teacher_id": doc["id"]})
        await db.users.insert_one(u)
        doc["user_id"] = u["id"]
    await db.teachers.insert_one(doc)
    await log_audit(user, "create", "teachers", doc["id"], None, {"full_name": doc["full_name"]}, request)
    return clean(doc)

@router.put("/teachers/{tid}")
async def update_teacher(tid: str, payload: TeacherCreate, request: Request, user=Depends(admin_only)):
    data = {k: v for k, v in payload.model_dump().items() if k not in ("create_account", "password")}
    data["updated_at"] = now_iso()
    await db.teachers.update_one({"id": tid}, {"$set": data})
    return clean(await db.teachers.find_one({"id": tid}))

@router.delete("/teachers/{tid}")
async def delete_teacher(tid: str, request: Request, user=Depends(admin_only)):
    await db.teachers.update_one({"id": tid}, {"$set": {"deleted_at": now_iso()}})
    await log_audit(user, "delete", "teachers", tid, None, None, request)
    return {"message": "deleted"}


# ---------------- Parents ----------------
@router.get("/parents")
async def list_parents(user=Depends(require_roles("admin", "teacher"))):
    docs = await db.parents.find({"deleted_at": None}).sort("full_name", 1).to_list(2000)
    out = []
    for p in docs:
        links = await db.student_parents.find({"parent_id": p["id"]}).to_list(50)
        names = []
        for l in links:
            s = await db.students.find_one({"id": l["student_id"]})
            if s:
                names.append(s["full_name"])
        p = clean(p); p["children"] = names
        out.append(p)
    return out

@router.post("/parents")
async def create_parent(payload: ParentCreate, request: Request, user=Depends(admin_only)):
    data = payload.model_dump()
    create_account = data.pop("create_account", False)
    password = data.pop("password", None)
    student_ids = data.pop("student_ids", [])
    doc = base_fields(); doc.update(data)
    if create_account and data.get("email"):
        if await db.users.find_one({"email": data["email"].lower()}):
            raise HTTPException(400, "Email already used")
        u = base_fields()
        u.update({"name": data["full_name"], "email": data["email"].lower(),
                  "password_hash": hash_password(password or "parent123"),
                  "role": "parent", "status": "active", "parent_id": doc["id"]})
        await db.users.insert_one(u)
        doc["user_id"] = u["id"]
    await db.parents.insert_one(doc)
    for sid in student_ids:
        await db.student_parents.insert_one({**base_fields(), "student_id": sid,
                                             "parent_id": doc["id"], "relationship": data.get("relationship")})
    await log_audit(user, "create", "parents", doc["id"], None, {"full_name": doc["full_name"]}, request)
    return clean(doc)

@router.put("/parents/{pid}")
async def update_parent(pid: str, payload: ParentCreate, request: Request, user=Depends(admin_only)):
    data = {k: v for k, v in payload.model_dump().items() if k not in ("create_account", "password", "student_ids")}
    data["updated_at"] = now_iso()
    await db.parents.update_one({"id": pid}, {"$set": data})
    student_ids = payload.student_ids
    if student_ids is not None:
        await db.student_parents.delete_many({"parent_id": pid})
        for sid in student_ids:
            await db.student_parents.insert_one({**base_fields(), "student_id": sid,
                                                 "parent_id": pid, "relationship": data.get("relationship")})
    return clean(await db.parents.find_one({"id": pid}))

@router.delete("/parents/{pid}")
async def delete_parent(pid: str, request: Request, user=Depends(admin_only)):
    await db.parents.update_one({"id": pid}, {"$set": {"deleted_at": now_iso()}})
    return {"message": "deleted"}


# ---------------- Users ----------------
@router.get("/users")
async def list_users(user=Depends(admin_only)):
    docs = await db.users.find({"deleted_at": None}).sort("created_at", -1).to_list(2000)
    out = []
    for u in docs:
        u.pop("password_hash", None)
        out.append(clean(u))
    return out

@router.post("/users")
async def create_user(payload: UserCreate, request: Request, user=Depends(admin_only)):
    email = payload.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(400, "Email already exists")
    doc = base_fields()
    doc.update({"name": payload.name, "email": email, "role": payload.role,
                "phone": payload.phone, "status": payload.status,
                "password_hash": hash_password(payload.password or "welcome123")})
    await db.users.insert_one(doc)
    await log_audit(user, "create", "users", doc["id"], None, {"email": email, "role": payload.role}, request)
    doc.pop("password_hash", None)
    return clean(doc)

@router.put("/users/{uid}")
async def update_user(uid: str, payload: UserUpdate, request: Request, user=Depends(admin_only)):
    data = {k: v for k, v in payload.model_dump().items() if v is not None}
    if "password" in data:
        data["password_hash"] = hash_password(data.pop("password"))
    if "email" in data:
        data["email"] = data["email"].lower()
    data["updated_at"] = now_iso()
    await db.users.update_one({"id": uid}, {"$set": data})
    u = await db.users.find_one({"id": uid}); u.pop("password_hash", None)
    return clean(u)

@router.delete("/users/{uid}")
async def delete_user(uid: str, request: Request, user=Depends(admin_only)):
    if uid == user["id"]:
        raise HTTPException(400, "Cannot delete yourself")
    await db.users.update_one({"id": uid}, {"$set": {"deleted_at": now_iso()}})
    return {"message": "deleted"}
