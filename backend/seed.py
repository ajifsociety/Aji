"""Seed demo data for first-run impression."""
import random
from datetime import datetime, timezone, timedelta
from core import db, base_fields, now_iso, hash_password

SUBJECTS = [
    ("PAI", "Pendidikan Agama Islam & Budi Pekerti", "Kelompok A"),
    ("PPKN", "Pendidikan Pancasila & Kewarganegaraan", "Kelompok A"),
    ("BIND", "Bahasa Indonesia", "Kelompok A"),
    ("MTK", "Matematika", "Kelompok A"),
    ("IPA", "Ilmu Pengetahuan Alam", "Kelompok A"),
    ("IPS", "Ilmu Pengetahuan Sosial", "Kelompok A"),
    ("PJOK", "Pendidikan Jasmani, Olahraga, dan Kesehatan", "Kelompok B"),
    ("SBDP", "Seni Budaya & Prakarya", "Kelompok B"),
    ("SUNDA", "Bahasa dan Sastra Sunda", "Kelompok B"),
    ("BING", "Bahasa Inggris", "Kelompok B"),
]

FIRST_NAMES = ["Ahmad", "Siti", "Budi", "Dewi", "Rizki", "Putri", "Fajar", "Nabila",
               "Andi", "Rina", "Dimas", "Aisyah", "Bayu", "Citra", "Eka", "Galih",
               "Hana", "Indra", "Joko", "Kartika"]
LAST_NAMES = ["Pratama", "Wijaya", "Nugroho", "Lestari", "Saputra", "Ramadhan",
              "Anggraini", "Kusuma", "Hidayat", "Maulana", "Permata", "Santoso"]


async def seed_all():
    if await db.students.count_documents({}) > 0:
        return
    # settings
    await db.settings.update_one({"key": "school"}, {"$set": {
        "key": "school", "school_name": "SD Negeri Harapan Bangsa",
        "school_address": "Jl. Pendidikan No. 1, Bandung, Jawa Barat",
        "principal": "Drs. Bambang Sutrisno, M.Pd.", "principal_nip": "196501011990031005",
        "npsn": "20200001", "phone": "(022) 1234567", "email": "info@harapanbangsa.sch.id"}}, upsert=True)

    # academic year + semesters
    year = base_fields(); year.update({"name": "2026/2027", "code": "20262027",
                                        "start_date": "2026-07-15", "end_date": "2027-06-20", "status": "active"})
    await db.academic_years.insert_one(year)
    sem1 = base_fields(); sem1.update({"academic_year_id": year["id"], "name": "Semester 1",
                                       "start_date": "2026-07-15", "end_date": "2026-12-20", "status": "active"})
    sem2 = base_fields(); sem2.update({"academic_year_id": year["id"], "name": "Semester 2",
                                       "start_date": "2027-01-05", "end_date": "2027-06-20", "status": "inactive"})
    await db.semesters.insert_many([sem1, sem2])

    # subjects
    subj_docs = []
    for code, name, grp in SUBJECTS:
        d = base_fields(); d.update({"code": code, "name": name, "subject_group": grp, "status": "active"})
        subj_docs.append(d)
    await db.subjects.insert_many(subj_docs)

    # teachers (+ demo teacher account)
    teacher_names = ["Ibu Sri Wahyuni, S.Pd.", "Bapak Agus Salim, S.Pd.", "Ibu Maya Sari, S.Pd.",
                     "Bapak Hendra Gunawan, S.Pd.", "Ibu Fitri Handayani, S.Pd.", "Bapak Yusuf Rahman, S.Pd."]
    teachers = []
    for i, tn in enumerate(teacher_names):
        t = base_fields()
        t.update({"full_name": tn, "nip": f"1985{i:02d}20200812100{i}", "gender": "P" if "Ibu" in tn else "L",
                  "email": f"teacher{i+1}@school.id", "phone": f"08123456{i:04d}",
                  "subject": SUBJECTS[i % len(SUBJECTS)][1], "status": "active"})
        teachers.append(t)
    # demo teacher gets an account
    demo_teacher_user = base_fields()
    demo_teacher_user.update({"name": teachers[0]["full_name"], "email": "teacher@school.id",
                              "password_hash": hash_password("teacher123"), "role": "teacher",
                              "status": "active", "teacher_id": teachers[0]["id"]})
    teachers[0]["user_id"] = demo_teacher_user["id"]
    teachers[0]["email"] = "teacher@school.id"
    await db.teachers.insert_many(teachers)
    await db.users.insert_one(demo_teacher_user)

    # classes 1A..6A
    classes = []
    for grade in range(1, 7):
        c = base_fields()
        c.update({"grade_level": str(grade), "name": f"{grade}A", "academic_year_id": year["id"],
                  "homeroom_teacher_id": teachers[(grade - 1) % len(teachers)]["id"],
                  "capacity": 30, "status": "active"})
        classes.append(c)
    await db.classes.insert_many(classes)

    # students + parents
    students = []
    parents = []
    links = []
    demo_student_user = None
    demo_parent_user = None
    demo_parent = None
    idx = 0
    for c in classes:
        for n in range(6):  # 6 students per class
            idx += 1
            fn = random.choice(FIRST_NAMES); ln = random.choice(LAST_NAMES)
            gender = random.choice(["L", "P"])
            s = base_fields()
            s.update({
                "full_name": f"{fn} {ln}", "gender": gender,
                "nis": f"2026{idx:04d}", "nisn": f"00{random.randint(10000000, 99999999)}",
                "nik": f"32730{random.randint(10000000000, 99999999999)}"[:16],
                "birth_place": "Bandung",
                "birth_date": f"{2020 - int(c['grade_level'])}-{random.randint(1,12):02d}-{random.randint(1,28):02d}",
                "religion": "Islam", "citizenship": "WNI",
                "street_address": f"Jl. Merdeka No. {idx}", "rt": "01", "rw": "02",
                "village": "Sukajadi", "district": "Sukajadi", "city": "Bandung", "province": "Jawa Barat",
                "postal_code": "40161", "living_arrangement": "With Parents", "transportation": "Sepeda",
                "child_order": random.randint(1, 3), "number_of_siblings": random.randint(0, 3),
                "phone": f"0813{random.randint(10000000,99999999)}", "special_needs": "None",
                "registration_type": "New Student", "admission_date": "2026-07-15",
                "student_number": f"SN2026{idx:04d}",
                "class_id": c["id"], "academic_year_id": year["id"],
                "initial_class": c["name"], "student_status": "active",
                "height": random.randint(110, 150), "weight": random.randint(20, 45),
            })
            students.append(s)
            # parent (father)
            p = base_fields()
            p.update({"full_name": f"Bapak {ln}", "relationship": "father",
                      "nik": f"32730{random.randint(10000000000, 99999999999)}"[:16],
                      "phone": s["phone"], "occupation": random.choice(["Wiraswasta", "Karyawan Swasta", "PNS", "Petani"]),
                      "address": s["street_address"]})
            parents.append(p)
            links.append({**base_fields(), "student_id": s["id"], "parent_id": p["id"], "relationship": "father"})

            # demo accounts on first student/parent
            if idx == 1:
                demo_student_user = base_fields()
                demo_student_user.update({"name": s["full_name"], "email": "student@school.id",
                                          "password_hash": hash_password("student123"), "role": "student",
                                          "status": "active"})
                s["user_id"] = demo_student_user["id"]
                s["email"] = "student@school.id"
                demo_parent = p
                demo_parent_user = base_fields()
                demo_parent_user.update({"name": p["full_name"], "email": "parent@school.id",
                                         "password_hash": hash_password("parent123"), "role": "parent",
                                         "status": "active", "parent_id": p["id"]})
                p["user_id"] = demo_parent_user["id"]
                p["email"] = "parent@school.id"

    await db.students.insert_many(students)
    await db.parents.insert_many(parents)
    await db.student_parents.insert_many(links)
    if demo_student_user:
        await db.users.insert_one(demo_student_user)
    if demo_parent_user:
        await db.users.insert_one(demo_parent_user)

    # link a 2nd & 3rd child to demo parent for multi-child demo
    if demo_parent:
        extra = [s for s in students if s["class_id"] != students[0]["class_id"]][:2]
        for s in extra:
            await db.student_parents.insert_one({**base_fields(), "student_id": s["id"],
                                                 "parent_id": demo_parent["id"], "relationship": "father"})

    # attendance for today + last 5 days (demo student's class)
    subj_ids = [d["id"] for d in subj_docs]
    today = datetime.now(timezone.utc)
    att_records = []
    class_students = {}
    for s in students:
        class_students.setdefault(s["class_id"], []).append(s)
    for day_offset in range(0, 6):
        date = (today - timedelta(days=day_offset)).strftime("%Y-%m-%d")
        for s in students:
            status = random.choices(["Present", "Sick", "Permission", "Absent"],
                                    weights=[85, 6, 6, 3])[0]
            a = base_fields()
            a.update({"student_id": s["id"], "date": date, "class_id": s["class_id"],
                      "status": status, "source": "teacher"})
            att_records.append(a)
    await db.attendance.insert_many(att_records)

    # grades for demo student + a few classmates (semester 1)
    grade_records = []
    for s in students[:12]:
        for sid in subj_ids:
            k = random.randint(70, 98); sk = random.randint(70, 98)
            fs = round((k + sk) / 2, 2)
            letter = "A" if fs >= 90 else "B" if fs >= 80 else "C" if fs >= 70 else "D"
            g = base_fields()
            g.update({"student_id": s["id"], "subject_id": sid, "academic_year_id": year["id"],
                      "semester_id": sem1["id"], "class_id": s["class_id"],
                      "knowledge_score": k, "skill_score": sk, "final_score": fs,
                      "grade": letter, "status": "Finalized", "teacher_id": teachers[0]["id"]})
            grade_records.append(g)
    await db.grades.insert_many(grade_records)

    # one pending parent request from demo parent
    if demo_parent_user:
        req = base_fields()
        req.update({"student_id": students[0]["id"], "request_type": "Sick",
                    "date": today.strftime("%Y-%m-%d"), "start_date": today.strftime("%Y-%m-%d"),
                    "end_date": today.strftime("%Y-%m-%d"), "reason": "Demam",
                    "description": "Anak sedang demam tinggi, mohon izin tidak masuk.",
                    "status": "Pending", "parent_user_id": demo_parent_user["id"],
                    "submitted_at": now_iso()})
        await db.attendance_requests.insert_one(req)
