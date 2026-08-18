"""Attendance, parent attendance requests, notifications."""
from fastapi import APIRouter, Depends, HTTPException, Request, Query
from datetime import datetime, timezone
from core import (db, base_fields, clean, now_iso, get_current_user, require_roles, log_audit)
from models import AttendanceCreate, AttendanceRequestCreate, RequestAction

router = APIRouter(prefix="/api", tags=["attendance"])
staff = require_roles("admin", "teacher")


async def _notify(user_id: str, title: str, message: str, ntype: str = "info", link: str = None):
    n = base_fields()
    n.update({"user_id": user_id, "title": title, "message": message,
              "type": ntype, "link": link, "status": "unread"})
    await db.notifications.insert_one(n)


async def _student_parent_user_ids(student_id: str):
    links = await db.student_parents.find({"parent_id": {"$ne": None}}).to_list(1000)
    plinks = await db.student_parents.find({"student_id": student_id}).to_list(50)
    uids = []
    for l in plinks:
        p = await db.parents.find_one({"id": l["parent_id"]})
        if p and p.get("user_id"):
            uids.append(p["user_id"])
    return uids


# ---------------- Attendance ----------------
@router.get("/attendance")
async def list_attendance(user=Depends(get_current_user), date: str = "", class_id: str = "",
                          student_id: str = ""):
    q = {"deleted_at": None}
    if date:
        q["date"] = date
    if class_id:
        q["class_id"] = class_id
    if student_id:
        q["student_id"] = student_id
    docs = await db.attendance.find(q).sort("date", -1).to_list(2000)
    out = []
    for d in docs:
        s = await db.students.find_one({"id": d.get("student_id")})
        d["student_name"] = s["full_name"] if s else None
        out.append(clean(d))
    return out


@router.post("/attendance")
async def record_attendance(payload: AttendanceCreate, request: Request, user=Depends(staff)):
    existing = await db.attendance.find_one({"student_id": payload.student_id,
                                             "date": payload.date, "deleted_at": None})
    doc_data = payload.model_dump()
    if existing:
        await db.attendance.update_one({"id": existing["id"]},
                                       {"$set": {**doc_data, "updated_at": now_iso(),
                                                 "recorded_by": user["id"]}})
        rec = await db.attendance.find_one({"id": existing["id"]})
    else:
        doc = base_fields(); doc.update(doc_data); doc["recorded_by"] = user["id"]
        await db.attendance.insert_one(doc)
        rec = doc
    await log_audit(user, "record", "attendance", rec["id"], None, doc_data, request)
    return clean(rec)


@router.post("/attendance/bulk")
async def bulk_attendance(payload: dict, request: Request, user=Depends(staff)):
    date = payload.get("date")
    class_id = payload.get("class_id")
    records = payload.get("records", [])
    saved = 0
    for r in records:
        existing = await db.attendance.find_one({"student_id": r["student_id"], "date": date, "deleted_at": None})
        data = {"student_id": r["student_id"], "date": date, "class_id": class_id,
                "status": r["status"], "note": r.get("note"), "recorded_by": user["id"]}
        if existing:
            await db.attendance.update_one({"id": existing["id"]}, {"$set": {**data, "updated_at": now_iso()}})
        else:
            doc = base_fields(); doc.update(data); await db.attendance.insert_one(doc)
        saved += 1
    await log_audit(user, "bulk_record", "attendance", class_id, None, {"date": date, "count": saved}, request)
    return {"saved": saved}


# ---------------- Attendance trends ----------------
@router.get("/attendance/trends")
async def attendance_trends(user=Depends(require_roles("admin", "teacher")),
                            class_id: str = "", days: int = 30):
    from datetime import datetime, timezone, timedelta
    days = max(1, min(days, 365))
    STATUSES = ["Present", "Permission", "Sick", "Absent", "Dispensation"]
    q = {"deleted_at": None}
    if class_id:
        q["class_id"] = class_id
    today = datetime.now(timezone.utc).date()
    start = today - timedelta(days=days - 1)
    q["date"] = {"$gte": start.isoformat(), "$lte": today.isoformat()}
    records = await db.attendance.find(q).to_list(20000)

    # daily
    daily_map = {}
    for r in records:
        d = daily_map.setdefault(r["date"], {s: 0 for s in STATUSES})
        if r["status"] in d:
            d[r["status"]] += 1
    daily = []
    cur = start
    while cur <= today:
        iso = cur.isoformat()
        row = {"date": iso}
        row.update(daily_map.get(iso, {s: 0 for s in STATUSES}))
        daily.append(row)
        cur += timedelta(days=1)

    # weekly (ISO week)
    weekly_map = {}
    for r in records:
        try:
            dt = datetime.fromisoformat(r["date"]).date()
        except Exception:
            continue
        y, w, _ = dt.isocalendar()
        key = f"{y}-W{w:02d}"
        wk = weekly_map.setdefault(key, {s: 0 for s in STATUSES})
        if r["status"] in wk:
            wk[r["status"]] += 1
    weekly = [{"week": k, **v} for k, v in sorted(weekly_map.items())]

    # monthly
    monthly_map = {}
    for r in records:
        key = r["date"][:7]
        mo = monthly_map.setdefault(key, {s: 0 for s in STATUSES})
        if r["status"] in mo:
            mo[r["status"]] += 1
    monthly = [{"month": k, **v} for k, v in sorted(monthly_map.items())]

    totals = {s: sum(x[s] for x in daily) for s in STATUSES}
    return {"daily": daily, "weekly": weekly, "monthly": monthly, "totals": totals, "statuses": STATUSES}



# ---------------- Attendance requests (parent) ----------------
@router.get("/attendance/requests")
async def list_requests(user=Depends(get_current_user), status: str = ""):
    q = {"deleted_at": None}
    if status:
        q["status"] = status
    if user["role"] == "parent":
        q["parent_user_id"] = user["id"]
    docs = await db.attendance_requests.find(q).sort("created_at", -1).to_list(1000)
    out = []
    for d in docs:
        s = await db.students.find_one({"id": d.get("student_id")})
        d["student_name"] = s["full_name"] if s else None
        out.append(clean(d))
    return out


@router.post("/attendance/requests")
async def create_request(payload: AttendanceRequestCreate, request: Request,
                         user=Depends(require_roles("parent", "admin"))):
    doc = base_fields(); doc.update(payload.model_dump())
    doc["status"] = "Pending"
    doc["parent_user_id"] = user["id"]
    doc["submitted_at"] = now_iso()
    # duplicate guard
    dup = await db.attendance_requests.find_one({
        "student_id": payload.student_id, "date": payload.date,
        "request_type": payload.request_type, "status": "Pending", "deleted_at": None})
    if dup:
        raise HTTPException(400, "A pending request for this student/date/type already exists")
    await db.attendance_requests.insert_one(doc)
    # notify admins
    admins = await db.users.find({"role": "admin", "deleted_at": None}).to_list(50)
    s = await db.students.find_one({"id": payload.student_id})
    sname = s["full_name"] if s else "a student"
    for a in admins:
        await _notify(a["id"], "New attendance request",
                      f"{user['name']} submitted a {payload.request_type} request for {sname}",
                      "request", "/attendance/requests")
    await log_audit(user, "create", "attendance_requests", doc["id"], None, payload.model_dump(), request)
    return clean(doc)


@router.put("/attendance/requests/{rid}/approve")
async def approve_request(rid: str, request: Request, user=Depends(staff)):
    req = await db.attendance_requests.find_one({"id": rid, "deleted_at": None})
    if not req:
        raise HTTPException(404, "Request not found")
    await db.attendance_requests.update_one({"id": rid}, {"$set": {
        "status": "Approved", "reviewed_by": user["id"], "reviewed_at": now_iso(), "updated_at": now_iso()}})
    # create official attendance record
    student = await db.students.find_one({"id": req["student_id"]})
    existing = await db.attendance.find_one({"student_id": req["student_id"], "date": req["date"], "deleted_at": None})
    att = {"student_id": req["student_id"], "date": req["date"],
           "class_id": student.get("class_id") if student else None,
           "status": req["request_type"], "note": req.get("reason"), "recorded_by": user["id"],
           "source": "parent_request"}
    if existing:
        await db.attendance.update_one({"id": existing["id"]}, {"$set": {**att, "updated_at": now_iso()}})
    else:
        doc = base_fields(); doc.update(att); await db.attendance.insert_one(doc)
    if req.get("parent_user_id"):
        await _notify(req["parent_user_id"], "Request approved",
                      f"Your {req['request_type']} request for {req['date']} was approved.",
                      "success", "/requests")
    await log_audit(user, "approve", "attendance_requests", rid, None, None, request)
    return {"message": "approved"}


@router.put("/attendance/requests/{rid}/reject")
async def reject_request(rid: str, payload: RequestAction, request: Request, user=Depends(staff)):
    req = await db.attendance_requests.find_one({"id": rid, "deleted_at": None})
    if not req:
        raise HTTPException(404, "Request not found")
    await db.attendance_requests.update_one({"id": rid}, {"$set": {
        "status": "Rejected", "rejection_reason": payload.reason,
        "reviewed_by": user["id"], "reviewed_at": now_iso(), "updated_at": now_iso()}})
    if req.get("parent_user_id"):
        await _notify(req["parent_user_id"], "Request rejected",
                      f"Your {req['request_type']} request for {req['date']} was rejected. Reason: {payload.reason or 'N/A'}",
                      "error", "/requests")
    await log_audit(user, "reject", "attendance_requests", rid, None, {"reason": payload.reason}, request)
    return {"message": "rejected"}


# ---------------- Notifications ----------------
@router.get("/notifications")
async def my_notifications(user=Depends(get_current_user)):
    docs = await db.notifications.find({"user_id": user["id"], "deleted_at": None}).sort("created_at", -1).to_list(100)
    unread = await db.notifications.count_documents({"user_id": user["id"], "status": "unread", "deleted_at": None})
    return {"unread": unread, "items": [clean(d) for d in docs]}


@router.put("/notifications/{nid}/read")
async def read_notification(nid: str, user=Depends(get_current_user)):
    await db.notifications.update_one({"id": nid, "user_id": user["id"]}, {"$set": {"status": "read"}})
    return {"message": "read"}


@router.put("/notifications/read-all")
async def read_all(user=Depends(get_current_user)):
    await db.notifications.update_many({"user_id": user["id"], "status": "unread"}, {"$set": {"status": "read"}})
    return {"message": "all read"}
