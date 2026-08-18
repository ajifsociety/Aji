from dotenv import load_dotenv
from pathlib import Path
load_dotenv(Path(__file__).parent / ".env")

import os
import logging
from fastapi import FastAPI
from starlette.middleware.cors import CORSMiddleware

from core import db, client, hash_password, verify_password, base_fields, now_iso
from routers.auth_router import router as auth_router
from routers.academics_router import router as academics_router
from routers.students_router import router as students_router
from routers.people_router import router as people_router
from routers.attendance_router import router as attendance_router
from routers.grades_router import router as grades_router
from routers.dashboard_router import router as dashboard_router
from routers.documents_router import router as documents_router
from routers.exports_router import router as exports_router
from seed import seed_all
from storage import init_storage

logging.basicConfig(level=logging.INFO,
                    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("school_sms")

app = FastAPI(title="School Student Management System")


@app.get("/api/")
async def root():
    return {"message": "School SMS API", "status": "ok"}


@app.get("/api/health")
async def health():
    return {"status": "healthy"}


for r in [auth_router, academics_router, students_router, people_router,
          attendance_router, grades_router, dashboard_router, documents_router, exports_router]:
    app.include_router(r)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


async def seed_admin():
    email = os.environ.get("ADMIN_EMAIL", "admin@school.id")
    password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": email})
    if existing is None:
        doc = base_fields()
        doc.update({"name": "Administrator", "email": email,
                    "password_hash": hash_password(password), "role": "admin", "status": "active"})
        await db.users.insert_one(doc)
        logger.info("Seeded admin user %s", email)
    elif not verify_password(password, existing.get("password_hash", "")):
        await db.users.update_one({"email": email},
                                  {"$set": {"password_hash": hash_password(password), "updated_at": now_iso()}})


@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id")
    await db.students.create_index("id")
    await db.students.create_index("nisn")
    await db.attendance.create_index([("student_id", 1), ("date", 1)])
    await db.login_attempts.create_index("identifier")
    await seed_admin()
    try:
        init_storage()
        logger.info("Object storage initialized")
    except Exception as e:
        logger.error("Storage init failed: %s", e)
    try:
        await seed_all()
        logger.info("Seed data ready")
    except Exception as e:
        logger.exception("Seeding failed: %s", e)


@app.on_event("shutdown")
async def shutdown():
    client.close()
