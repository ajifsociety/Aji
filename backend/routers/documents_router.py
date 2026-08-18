"""Student document uploads (Emergent object storage)."""
import uuid
from fastapi import APIRouter, Depends, HTTPException, Request, UploadFile, File, Form, Response
from core import db, base_fields, clean, now_iso, get_current_user, require_roles, log_audit
from storage import put_object, get_object, MIME_TYPES, APP_NAME

router = APIRouter(prefix="/api", tags=["documents"])
admin_only = require_roles("admin")

ALLOWED_EXT = {"pdf", "jpg", "jpeg", "png", "webp"}
MAX_SIZE = 5 * 1024 * 1024  # 5MB

DOC_TYPES = ["Birth Certificate", "Family Card", "Student Photo", "KIP/PIP Document",
             "Transfer Letter", "Medical Certificate", "Parent Permission Document",
             "Graduation Document", "Diploma", "Other"]


@router.get("/document-types")
async def document_types(user=Depends(get_current_user)):
    return DOC_TYPES


@router.get("/students/{sid}/documents")
async def list_documents(sid: str, user=Depends(get_current_user)):
    docs = await db.student_documents.find({"student_id": sid, "is_deleted": False}).sort("created_at", -1).to_list(200)
    return [clean(d) for d in docs]


@router.post("/students/{sid}/documents")
async def upload_document(sid: str, request: Request, file: UploadFile = File(...),
                          doc_type: str = Form("Other"), user=Depends(admin_only)):
    student = await db.students.find_one({"id": sid, "deleted_at": None})
    if not student:
        raise HTTPException(404, "Student not found")
    ext = (file.filename.rsplit(".", 1)[-1] if "." in file.filename else "").lower()
    if ext not in ALLOWED_EXT:
        raise HTTPException(400, f"Invalid file type. Allowed: {', '.join(sorted(ALLOWED_EXT))}")
    data = await file.read()
    if len(data) > MAX_SIZE:
        raise HTTPException(400, "File too large (max 5MB)")
    content_type = MIME_TYPES.get(ext, file.content_type or "application/octet-stream")
    path = f"{APP_NAME}/students/{sid}/{uuid.uuid4()}.{ext}"
    try:
        result = put_object(path, data, content_type)
    except Exception as e:
        raise HTTPException(502, f"Storage upload failed: {e}")
    doc = base_fields()
    doc.update({
        "student_id": sid, "doc_type": doc_type,
        "storage_path": result["path"], "original_filename": file.filename,
        "content_type": content_type, "size": result.get("size", len(data)),
        "is_deleted": False, "uploaded_by": user["id"],
    })
    await db.student_documents.insert_one(doc)
    await log_audit(user, "upload", "student_documents", doc["id"], None,
                    {"doc_type": doc_type, "filename": file.filename}, request)
    return clean(doc)


@router.get("/documents/{doc_id}/download")
async def download_document(doc_id: str, user=Depends(get_current_user)):
    rec = await db.student_documents.find_one({"id": doc_id, "is_deleted": False})
    if not rec:
        raise HTTPException(404, "Document not found")
    try:
        data, ctype = get_object(rec["storage_path"])
    except Exception as e:
        raise HTTPException(502, f"Storage download failed: {e}")
    return Response(content=data, media_type=rec.get("content_type", ctype),
                    headers={"Content-Disposition": f'inline; filename="{rec["original_filename"]}"'})


@router.delete("/documents/{doc_id}")
async def delete_document(doc_id: str, request: Request, user=Depends(admin_only)):
    rec = await db.student_documents.find_one({"id": doc_id, "is_deleted": False})
    if not rec:
        raise HTTPException(404, "Document not found")
    await db.student_documents.update_one({"id": doc_id}, {"$set": {"is_deleted": True, "updated_at": now_iso()}})
    await log_audit(user, "delete", "student_documents", doc_id, None, None, request)
    return {"message": "deleted"}
