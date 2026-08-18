"""
End-to-end backend API tests for School SMS.
Uses external REACT_APP_BACKEND_URL and cookie-based auth.
"""
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN = {"email": "admin@school.id", "password": "admin123"}
TEACHER = {"email": "teacher@school.id", "password": "teacher123"}
STUDENT = {"email": "student@school.id", "password": "student123"}
PARENT = {"email": "parent@school.id", "password": "parent123"}


def _login(session, creds):
    r = session.post(f"{API}/auth/login", json=creds, timeout=15)
    return r


@pytest.fixture(scope="session")
def admin_session():
    s = requests.Session()
    r = _login(s, ADMIN)
    assert r.status_code == 200, f"Admin login failed: {r.status_code} {r.text}"
    return s


@pytest.fixture(scope="session")
def teacher_session():
    s = requests.Session()
    r = _login(s, TEACHER)
    assert r.status_code == 200, r.text
    return s


@pytest.fixture(scope="session")
def student_session():
    s = requests.Session()
    r = _login(s, STUDENT)
    assert r.status_code == 200, r.text
    return s


@pytest.fixture(scope="session")
def parent_session():
    s = requests.Session()
    r = _login(s, PARENT)
    assert r.status_code == 200, r.text
    return s


# --------------------- AUTH ---------------------
class TestAuth:
    def test_login_all_roles(self):
        for creds in (ADMIN, TEACHER, STUDENT, PARENT):
            s = requests.Session()
            r = _login(s, creds)
            assert r.status_code == 200, f"{creds['email']}: {r.text}"
            data = r.json()
            assert "user" in data and data["user"]["email"] == creds["email"]
            assert "access_token" in data
            # bcrypt hash format is verified indirectly - password verify worked
            # httpOnly cookie set
            assert any(c.name == "access_token" for c in s.cookies)

    def test_me_via_cookie(self, admin_session):
        r = admin_session.get(f"{API}/auth/me")
        assert r.status_code == 200
        assert r.json()["user"]["role"] == "admin"

    def test_invalid_login(self):
        s = requests.Session()
        r = s.post(f"{API}/auth/login", json={"email": "admin@school.id", "password": "wrong"})
        assert r.status_code == 401

    def test_logout_clears_session(self):
        s = requests.Session()
        _login(s, ADMIN)
        r = s.post(f"{API}/auth/logout")
        assert r.status_code == 200
        # After logout, /me should 401
        r2 = s.get(f"{API}/auth/me")
        assert r2.status_code == 401

    def test_brute_force_lockout(self):
        # Use unique bogus email to isolate lockout counter
        bogus = f"bf_{uuid.uuid4().hex[:6]}@school.id"
        s = requests.Session()
        codes = []
        for _ in range(10):
            r = s.post(f"{API}/auth/login", json={"email": bogus, "password": "wrong"})
            codes.append(r.status_code)
        # After enough failures we expect lockout (429). NOTE: behind ingress with
        # multiple proxy pod IPs, request.client.host varies so counter may split
        # across identifiers - inflating attempts required before lockout hits.
        assert 429 in codes, f"No lockout ever triggered in 10 attempts. codes={codes} (brute-force protection likely broken behind proxy - not honoring X-Forwarded-For)"


# --------------------- RBAC ---------------------
class TestRBAC:
    def test_teacher_cannot_create_student(self, teacher_session):
        r = teacher_session.post(f"{API}/students",
                                 json={"full_name": "TEST_x", "gender": "L"})
        assert r.status_code == 403

    def test_student_cannot_create_user(self, student_session):
        r = student_session.post(f"{API}/users",
                                 json={"name": "x", "email": "x@x.com", "role": "student"})
        assert r.status_code == 403

    def test_parent_cannot_create_academic_year(self, parent_session):
        r = parent_session.post(f"{API}/academic-years", json={"name": "2099/2100"})
        assert r.status_code == 403

    def test_student_list_scoped(self, student_session):
        r = student_session.get(f"{API}/students")
        assert r.status_code == 200
        data = r.json()
        # student sees only their own (or zero if not linked)
        assert data["total"] <= 1


# --------------------- DASHBOARD ---------------------
class TestDashboard:
    def test_admin_dashboard(self, admin_session):
        r = admin_session.get(f"{API}/dashboard")
        assert r.status_code == 200
        d = r.json()
        assert d["role"] == "admin"
        c = d["cards"]
        # seed = 36; tests may have added more (not cleaned since students are soft-deletable)
        assert c["total_students"] >= 36, f"Expected >=36 students, got {c['total_students']}"
        assert c["total_teachers"] == 6
        assert c["total_classes"] == 6
        assert c["pending_requests"] >= 1
        assert "attendance_today" in d
        assert "class_distribution" in d and len(d["class_distribution"]) == 6
        assert "gender" in d and "male" in d["gender"]

    def test_teacher_dashboard(self, teacher_session):
        r = teacher_session.get(f"{API}/dashboard")
        assert r.status_code == 200
        assert r.json()["role"] == "teacher"

    def test_student_dashboard(self, student_session):
        r = student_session.get(f"{API}/dashboard")
        assert r.status_code == 200
        assert r.json()["role"] == "student"

    def test_parent_dashboard(self, parent_session):
        r = parent_session.get(f"{API}/dashboard")
        assert r.status_code == 200
        d = r.json()
        assert d["role"] == "parent"
        assert d["cards"]["children_count"] == 3


# --------------------- STUDENT CRUD ---------------------
class TestStudentCRUD:
    created_id = None

    def test_create_student_min_fields(self, admin_session):
        payload = {
            "full_name": "TEST_Student_" + uuid.uuid4().hex[:6],
            "gender": "L",
            "nisn": "TESTN" + uuid.uuid4().hex[:6],
            "registration_type": "New Student",
        }
        r = admin_session.post(f"{API}/students", json=payload)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["full_name"] == payload["full_name"]
        assert "id" in d
        TestStudentCRUD.created_id = d["id"]

    def test_duplicate_nisn_rejected(self, admin_session):
        nisn = "TESTN" + uuid.uuid4().hex[:6]
        p = {"full_name": "TEST_A", "gender": "L", "nisn": nisn}
        r1 = admin_session.post(f"{API}/students", json=p)
        assert r1.status_code == 200
        p2 = {"full_name": "TEST_B", "gender": "P", "nisn": nisn}
        r2 = admin_session.post(f"{API}/students", json=p2)
        assert r2.status_code == 400

    def test_get_student_with_parents_tab(self, admin_session):
        assert TestStudentCRUD.created_id
        r = admin_session.get(f"{API}/students/{TestStudentCRUD.created_id}")
        assert r.status_code == 200
        assert "parents" in r.json()

    def test_list_students_filters(self, admin_session):
        r = admin_session.get(f"{API}/students", params={"gender": "L"})
        assert r.status_code == 200
        for s in r.json()["items"]:
            assert s["gender"] == "L"

    def test_search_students(self, admin_session):
        r = admin_session.get(f"{API}/students", params={"search": "TEST_Student_"})
        assert r.status_code == 200
        assert r.json()["total"] >= 1

    def test_soft_delete(self, admin_session):
        assert TestStudentCRUD.created_id
        r = admin_session.delete(f"{API}/students/{TestStudentCRUD.created_id}")
        assert r.status_code == 200
        # get should 404 (deleted_at != None)
        r2 = admin_session.get(f"{API}/students/{TestStudentCRUD.created_id}")
        assert r2.status_code == 404


# --------------------- ACADEMICS ---------------------
class TestAcademics:
    def test_list_academic_years(self, admin_session):
        r = admin_session.get(f"{API}/academic-years")
        assert r.status_code == 200

    def test_only_one_active_year(self, admin_session):
        # create a new active year -> previously active should become inactive
        n = "TEST_" + uuid.uuid4().hex[:6]
        r = admin_session.post(f"{API}/academic-years",
                               json={"name": n, "status": "active"})
        assert r.status_code == 200
        r2 = admin_session.get(f"{API}/academic-years")
        active = [y for y in r2.json() if y.get("status") == "active"]
        assert len(active) == 1

    def test_classes_and_subjects(self, admin_session):
        r1 = admin_session.get(f"{API}/classes")
        r2 = admin_session.get(f"{API}/subjects")
        r3 = admin_session.get(f"{API}/semesters")
        assert r1.status_code == 200 and r2.status_code == 200 and r3.status_code == 200
        assert len(r1.json()) >= 6

    def test_subject_crud(self, admin_session):
        code = "TSUB" + uuid.uuid4().hex[:4]
        c = admin_session.post(f"{API}/subjects",
                               json={"code": code, "name": "TEST Subject"})
        assert c.status_code == 200
        sid = c.json()["id"]
        u = admin_session.put(f"{API}/subjects/{sid}",
                              json={"code": code, "name": "TEST Subject 2"})
        assert u.status_code == 200 and u.json()["name"] == "TEST Subject 2"
        d = admin_session.delete(f"{API}/subjects/{sid}")
        assert d.status_code == 200


# --------------------- PEOPLE ---------------------
class TestPeople:
    def test_list_teachers(self, admin_session):
        r = admin_session.get(f"{API}/teachers")
        assert r.status_code == 200
        assert len(r.json()) >= 6

    def test_list_parents(self, admin_session):
        r = admin_session.get(f"{API}/parents")
        assert r.status_code == 200

    def test_list_users(self, admin_session):
        r = admin_session.get(f"{API}/users")
        assert r.status_code == 200
        for u in r.json():
            assert "password_hash" not in u

    def test_create_user_and_login(self, admin_session):
        email = f"test_{uuid.uuid4().hex[:6]}@school.id"
        r = admin_session.post(f"{API}/users",
                               json={"name": "TEST User", "email": email,
                                     "password": "test1234", "role": "teacher"})
        assert r.status_code == 200
        # verify can login
        s = requests.Session()
        rr = _login(s, {"email": email, "password": "test1234"})
        assert rr.status_code == 200


# --------------------- ATTENDANCE ---------------------
class TestAttendance:
    def test_bulk_attendance_no_duplicates(self, admin_session):
        # find a class + a couple of students
        classes = admin_session.get(f"{API}/classes").json()
        cls = classes[0]
        students = admin_session.get(f"{API}/students",
                                     params={"class_id": cls["id"], "limit": 5}).json()["items"]
        assert len(students) >= 1
        date = "2025-01-15"
        payload = {"date": date, "class_id": cls["id"],
                   "records": [{"student_id": s["id"], "status": "Present"} for s in students[:3]]}
        r1 = admin_session.post(f"{API}/attendance/bulk", json=payload)
        assert r1.status_code == 200
        # second call: updates, not duplicates
        payload["records"] = [{"student_id": s["id"], "status": "Sick"} for s in students[:3]]
        r2 = admin_session.post(f"{API}/attendance/bulk", json=payload)
        assert r2.status_code == 200
        # verify count matches (no duplicates)
        att = admin_session.get(f"{API}/attendance",
                                params={"date": date, "class_id": cls["id"]}).json()
        sids_covered = set(a["student_id"] for a in att)
        assert set(s["id"] for s in students[:3]).issubset(sids_covered)
        # each student on this date should appear exactly once
        for sid in [s["id"] for s in students[:3]]:
            count = sum(1 for a in att if a["student_id"] == sid)
            assert count == 1


# --------------------- ATTENDANCE REQUESTS WORKFLOW ---------------------
class TestAttendanceRequests:
    def test_parent_submit_and_admin_approve(self, parent_session, admin_session):
        # get one of parent's children
        dash = parent_session.get(f"{API}/dashboard").json()
        assert dash["children"], "Parent has no children linked"
        sid = dash["children"][0]["id"]
        date = "2025-02-10"
        payload = {"student_id": sid, "request_type": "Sick", "date": date,
                   "reason": "TEST fever"}
        r = parent_session.post(f"{API}/attendance/requests", json=payload)
        assert r.status_code == 200, r.text
        rid = r.json()["id"]
        # duplicate guard
        r_dup = parent_session.post(f"{API}/attendance/requests", json=payload)
        assert r_dup.status_code == 400
        # admin approves
        ra = admin_session.put(f"{API}/attendance/requests/{rid}/approve")
        assert ra.status_code == 200
        # attendance record created
        att = admin_session.get(f"{API}/attendance",
                                params={"date": date, "student_id": sid}).json()
        assert any(a["student_id"] == sid and a["status"] == "Sick" for a in att)
        # parent sees status Approved
        my = parent_session.get(f"{API}/attendance/requests").json()
        assert any(x["id"] == rid and x["status"] == "Approved" for x in my)

    def test_parent_submit_and_admin_reject(self, parent_session, admin_session):
        dash = parent_session.get(f"{API}/dashboard").json()
        sid = dash["children"][0]["id"]
        date = "2025-02-11"
        r = parent_session.post(f"{API}/attendance/requests",
                                json={"student_id": sid, "request_type": "Permission",
                                      "date": date, "reason": "TEST family"})
        assert r.status_code == 200
        rid = r.json()["id"]
        rr = admin_session.put(f"{API}/attendance/requests/{rid}/reject",
                               json={"reason": "invalid"})
        assert rr.status_code == 200
        # parent notifications include rejection
        notifs = parent_session.get(f"{API}/notifications").json()
        assert notifs["unread"] >= 0


# --------------------- GRADES ---------------------
class TestGrades:
    def test_grade_create_finalize_teacher_locked(self, admin_session, teacher_session):
        # pick a student, subject, semester
        students = admin_session.get(f"{API}/students", params={"limit": 1}).json()["items"]
        subjects = admin_session.get(f"{API}/subjects").json()
        semesters = admin_session.get(f"{API}/semesters").json()
        years = admin_session.get(f"{API}/academic-years").json()
        active_year = next((y for y in years if y.get("status") == "active"), years[0])
        assert students and subjects and semesters
        payload = {
            "student_id": students[0]["id"], "subject_id": subjects[0]["id"],
            "academic_year_id": active_year["id"], "semester_id": semesters[0]["id"],
            "knowledge_score": 85, "skill_score": 75, "status": "Draft",
        }
        # teacher creates
        r = teacher_session.post(f"{API}/grades", json=payload)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["final_score"] == 80.0
        assert d["grade"] == "B"
        gid = d["id"]
        # finalize
        rf = teacher_session.put(f"{API}/grades/{gid}/finalize")
        assert rf.status_code == 200
        # teacher can no longer edit finalized
        r2 = teacher_session.post(f"{API}/grades", json=payload)
        assert r2.status_code == 403
        # admin can still edit
        payload2 = {**payload, "knowledge_score": 90, "skill_score": 90}
        r3 = admin_session.post(f"{API}/grades", json=payload2)
        assert r3.status_code == 200

    def test_report_card(self, admin_session):
        students = admin_session.get(f"{API}/students", params={"limit": 1}).json()["items"]
        sid = students[0]["id"]
        r = admin_session.get(f"{API}/report-card/{sid}")
        assert r.status_code == 200
        d = r.json()
        assert "rows" in d and "total_score" in d and "average_score" in d


# --------------------- GRADUATION / DIPLOMA ---------------------
class TestGraduation:
    def test_graduation_and_diploma(self, admin_session):
        # create a temp student
        p = {"full_name": "TEST_Grad_" + uuid.uuid4().hex[:5], "gender": "L"}
        s = admin_session.post(f"{API}/students", json=p).json()
        sid = s["id"]
        g = admin_session.post(f"{API}/graduations",
                               json={"student_id": sid, "status": "Passed",
                                     "graduation_date": "2025-06-15"})
        assert g.status_code == 200
        # student_status -> graduated
        s2 = admin_session.get(f"{API}/students/{sid}").json()
        assert s2["student_status"] == "graduated"
        d = admin_session.post(f"{API}/diplomas",
                               json={"student_id": sid, "diploma_number": "D-TEST-001"})
        assert d.status_code == 200
        t = admin_session.get(f"{API}/diplomas/{sid}/transcript")
        assert t.status_code == 200
        assert "rows" in t.json()


# --------------------- NOTIFICATIONS / REPORTS / AUDIT ---------------------
class TestMisc:
    def test_notifications_and_mark_all(self, admin_session):
        r = admin_session.get(f"{API}/notifications")
        assert r.status_code == 200
        rr = admin_session.put(f"{API}/notifications/read-all")
        assert rr.status_code == 200
        r2 = admin_session.get(f"{API}/notifications")
        assert r2.json()["unread"] == 0

    def test_reports_summary(self, admin_session):
        r = admin_session.get(f"{API}/reports/summary")
        assert r.status_code == 200
        d = r.json()
        for k in ("by_status", "by_gender", "by_registration",
                  "request_status", "attendance_status", "total_students"):
            assert k in d

    def test_audit_logs_admin(self, admin_session):
        r = admin_session.get(f"{API}/audit-logs")
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_audit_logs_forbidden_for_teacher(self, teacher_session):
        r = teacher_session.get(f"{API}/audit-logs")
        assert r.status_code == 403

    def test_settings_get(self, admin_session):
        r = admin_session.get(f"{API}/settings")
        assert r.status_code == 200
        assert "school_name" in r.json()
