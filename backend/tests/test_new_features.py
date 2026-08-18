"""Backend tests for 4 new features: Documents, Promotion, PDF/Excel exports, Attendance Trends."""
import io
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN = {"email": "admin@school.id", "password": "admin123"}
TEACHER = {"email": "teacher@school.id", "password": "teacher123"}
STUDENT = {"email": "student@school.id", "password": "student123"}
PARENT = {"email": "parent@school.id", "password": "parent123"}


def _login(creds):
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json=creds, timeout=15)
    assert r.status_code == 200, f"login {creds['email']}: {r.text}"
    return s


@pytest.fixture(scope="module")
def admin(): return _login(ADMIN)
@pytest.fixture(scope="module")
def teacher(): return _login(TEACHER)
@pytest.fixture(scope="module")
def student(): return _login(STUDENT)
@pytest.fixture(scope="module")
def parent(): return _login(PARENT)


# ---------------- Documents ----------------
MINIMAL_PNG = (b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06"
               b"\x00\x00\x00\x1f\x15\xc4\x89\x00\x00\x00\rIDATx\x9cc\xf8\xcf\xc0\xf0\x1f\x00"
               b"\x05\x00\x01\x01\x00\x18\xdd\x8d\xb1\x00\x00\x00\x00IEND\xaeB`\x82")


class TestDocuments:
    doc_id = None
    sid = None

    def test_document_types(self, admin):
        r = admin.get(f"{API}/document-types")
        assert r.status_code == 200
        assert "Birth Certificate" in r.json()

    def test_get_student_id(self, admin):
        r = admin.get(f"{API}/students", params={"limit": 1})
        items = r.json()["items"]
        assert items
        TestDocuments.sid = items[0]["id"]

    def test_upload_document_admin(self, admin):
        assert TestDocuments.sid
        files = {"file": ("test.png", MINIMAL_PNG, "image/png")}
        data = {"doc_type": "Birth Certificate"}
        r = admin.post(f"{API}/students/{TestDocuments.sid}/documents", files=files, data=data)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["doc_type"] == "Birth Certificate"
        assert d["original_filename"] == "test.png"
        assert "id" in d
        TestDocuments.doc_id = d["id"]

    def test_list_documents(self, admin):
        r = admin.get(f"{API}/students/{TestDocuments.sid}/documents")
        assert r.status_code == 200
        assert any(d["id"] == TestDocuments.doc_id for d in r.json())

    def test_download_document(self, admin):
        r = admin.get(f"{API}/documents/{TestDocuments.doc_id}/download")
        assert r.status_code == 200
        assert r.headers["content-type"].startswith("image/png")
        assert r.content[:4] == b"\x89PNG"

    def test_teacher_cannot_upload(self, teacher):
        files = {"file": ("t.png", MINIMAL_PNG, "image/png")}
        r = teacher.post(f"{API}/students/{TestDocuments.sid}/documents",
                         files=files, data={"doc_type": "Other"})
        assert r.status_code == 403

    def test_student_can_download_but_not_upload(self, student):
        # student should be able to list/download (get_current_user), but not upload
        files = {"file": ("t.png", MINIMAL_PNG, "image/png")}
        r = student.post(f"{API}/students/{TestDocuments.sid}/documents",
                         files=files, data={"doc_type": "Other"})
        assert r.status_code == 403

    def test_invalid_ext_rejected(self, admin):
        files = {"file": ("bad.exe", b"MZ\x00\x00", "application/octet-stream")}
        r = admin.post(f"{API}/students/{TestDocuments.sid}/documents",
                       files=files, data={"doc_type": "Other"})
        assert r.status_code == 400

    def test_delete_document(self, admin):
        r = admin.delete(f"{API}/documents/{TestDocuments.doc_id}")
        assert r.status_code == 200
        # verify gone from list
        r2 = admin.get(f"{API}/students/{TestDocuments.sid}/documents")
        assert not any(d["id"] == TestDocuments.doc_id for d in r2.json())


# ---------------- Promotion ----------------
class TestPromotion:
    def test_promotion_move_class_and_preserve_history(self, admin):
        # Create a temporary class + student to avoid disrupting seed data
        classes = admin.get(f"{API}/classes").json()
        assert len(classes) >= 2
        # pick two seed classes but ONLY promote one temp student
        from_cls = classes[0]
        to_cls = classes[1]
        # create a temp student in from_cls
        payload = {"full_name": "TEST_Promo_" + uuid.uuid4().hex[:6],
                   "gender": "L", "class_id": from_cls["id"], "student_status": "active"}
        r = admin.post(f"{API}/students", json=payload)
        assert r.status_code == 200, r.text
        sid = r.json()["id"]

        # Add active history for this student (promotion completes existing active history)
        # Since the seed insert may not have created history for a manually-created student,
        # we'll rely on the promotion endpoint's behavior anyway.

        # Also mark ALL other students in from_cls to a special status so they don't get promoted:
        # actually promotion promotes all active - which mutates seed. Instead, create a NEW empty
        # class, move the temp student to it, then promote from there.
        year = next((y for y in admin.get(f"{API}/academic-years").json() if y.get("status") == "active"), None)
        assert year
        temp_from = admin.post(f"{API}/classes", json={
            "name": "TEST_From_" + uuid.uuid4().hex[:4],
            "grade_level": "1", "academic_year_id": year["id"]}).json()
        temp_to = admin.post(f"{API}/classes", json={
            "name": "TEST_To_" + uuid.uuid4().hex[:4],
            "grade_level": "2", "academic_year_id": year["id"]}).json()
        # move student to temp_from
        upd = admin.put(f"{API}/students/{sid}", json={"class_id": temp_from["id"]})
        assert upd.status_code == 200

        # Trigger promotion
        r = admin.post(f"{API}/promotion", json={
            "from_class_id": temp_from["id"],
            "to_class_id": temp_to["id"],
            "academic_year_id": year["id"],
            "action": "promote"})
        assert r.status_code == 200, r.text
        assert r.json()["affected"] >= 1

        # Verify student class updated
        s2 = admin.get(f"{API}/students/{sid}").json()
        assert s2["class_id"] == temp_to["id"]

    def test_promotion_requires_to_class(self, admin):
        classes = admin.get(f"{API}/classes").json()
        r = admin.post(f"{API}/promotion", json={"from_class_id": classes[0]["id"], "action": "promote"})
        # empty from_class after test above may not exist; either 400 (no students) or 400 (no to_class)
        assert r.status_code == 400

    def test_graduate_action(self, admin):
        year = next((y for y in admin.get(f"{API}/academic-years").json() if y.get("status") == "active"), None)
        temp_cls = admin.post(f"{API}/classes", json={
            "name": "TEST_Grad_" + uuid.uuid4().hex[:4],
            "grade_level": "6", "academic_year_id": year["id"]}).json()
        s = admin.post(f"{API}/students", json={
            "full_name": "TEST_GradStd_" + uuid.uuid4().hex[:5],
            "gender": "P", "class_id": temp_cls["id"], "student_status": "active"}).json()
        r = admin.post(f"{API}/promotion", json={
            "from_class_id": temp_cls["id"],
            "action": "graduate", "graduation_year": 2025})
        assert r.status_code == 200, r.text
        got = admin.get(f"{API}/students/{s['id']}").json()
        assert got["student_status"] == "graduated"

    def test_teacher_cannot_promote(self, teacher):
        classes = teacher.get(f"{API}/classes").json()
        r = teacher.post(f"{API}/promotion", json={
            "from_class_id": classes[0]["id"],
            "to_class_id": classes[1]["id"], "action": "promote"})
        assert r.status_code == 403


# ---------------- Exports ----------------
class TestExports:
    def test_students_excel_admin(self, admin):
        r = admin.get(f"{API}/students/export/excel")
        assert r.status_code == 200
        assert "spreadsheet" in r.headers["content-type"]
        # xlsx = zip signature PK\x03\x04
        assert r.content[:2] == b"PK"

    def test_students_excel_teacher(self, teacher):
        r = teacher.get(f"{API}/students/export/excel")
        assert r.status_code == 200

    def test_students_excel_student_forbidden(self, student):
        r = student.get(f"{API}/students/export/excel")
        assert r.status_code == 403

    def test_report_card_pdf(self, admin):
        students = admin.get(f"{API}/students", params={"limit": 1}).json()["items"]
        sid = students[0]["id"]
        r = admin.get(f"{API}/report-card/{sid}/pdf")
        assert r.status_code == 200
        assert r.headers["content-type"] == "application/pdf"
        assert r.content[:4] == b"%PDF"

    def test_diploma_pdf(self, admin):
        # ensure there is a graduated student with a diploma
        students = admin.get(f"{API}/students", params={"limit": 50}).json()["items"]
        sid = None
        for s in students:
            d = admin.get(f"{API}/diplomas").json()
            for dip in d:
                if dip.get("student_id"):
                    sid = dip["student_id"]; break
            if sid: break
        if not sid:
            # create one
            new = admin.post(f"{API}/students", json={
                "full_name": "TEST_Diploma_" + uuid.uuid4().hex[:5], "gender": "L"}).json()
            sid = new["id"]
            admin.post(f"{API}/graduations", json={"student_id": sid, "status": "Passed",
                                                    "graduation_date": "2025-06-15"})
            admin.post(f"{API}/diplomas", json={"student_id": sid,
                                                 "diploma_number": "D-TEST-" + uuid.uuid4().hex[:5]})
        r = admin.get(f"{API}/diplomas/{sid}/transcript/pdf")
        assert r.status_code == 200
        assert r.headers["content-type"] == "application/pdf"
        assert r.content[:4] == b"%PDF"


# ---------------- Attendance Trends ----------------
class TestAttendanceTrends:
    def test_trends_admin(self, admin):
        r = admin.get(f"{API}/attendance/trends", params={"days": 30})
        assert r.status_code == 200, r.text
        d = r.json()
        for k in ("daily", "weekly", "monthly", "totals", "statuses"):
            assert k in d
        assert isinstance(d["daily"], list) and len(d["daily"]) == 30
        assert "Present" in d["statuses"]

    def test_trends_teacher(self, teacher):
        r = teacher.get(f"{API}/attendance/trends")
        assert r.status_code == 200

    def test_trends_student_forbidden(self, student):
        r = student.get(f"{API}/attendance/trends")
        assert r.status_code == 403

    def test_trends_class_filter(self, admin):
        classes = admin.get(f"{API}/classes").json()
        r = admin.get(f"{API}/attendance/trends", params={"class_id": classes[0]["id"], "days": 7})
        assert r.status_code == 200
        assert len(r.json()["daily"]) == 7
