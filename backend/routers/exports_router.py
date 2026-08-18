"""PDF & Excel exports."""
import io
import os
from fastapi import APIRouter, Depends, HTTPException, Response, Query
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill

from core import db, clean, get_current_user, require_roles

router = APIRouter(prefix="/api", tags=["exports"])
staff = require_roles("admin", "teacher")

LOGO_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "assets", "logo.png")

PRIMARY = colors.HexColor("#1a6b45")
LIGHT = colors.HexColor("#e6f3ec")


async def _school():
    s = await db.settings.find_one({"key": "school"})
    if s:
        return s
    return {"school_name": "SD Negeri Harapan Bangsa",
            "school_address": "Jl. Pendidikan No. 1, Bandung, Jawa Barat",
            "principal": "Drs. Bambang Sutrisno, M.Pd."}


def _table_style():
    return TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), PRIMARY),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cccccc")),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT]),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ])


def _header(story, styles, school, title):
    if os.path.exists(LOGO_PATH):
        try:
            logo = Image(LOGO_PATH, width=18 * mm, height=18 * mm)
            logo.hAlign = "CENTER"
            story.append(logo)
            story.append(Spacer(1, 4))
        except Exception:
            pass
    story.append(Paragraph(school["school_name"], styles["SchoolName"]))
    story.append(Paragraph(school.get("school_address", ""), styles["SchoolAddr"]))
    story.append(Spacer(1, 4))
    story.append(Paragraph(title, styles["DocTitle"]))
    story.append(Spacer(1, 10))


def _styles():
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle("SchoolName", fontName="Helvetica-Bold", fontSize=15, alignment=1, textColor=PRIMARY))
    styles.add(ParagraphStyle("SchoolAddr", fontName="Helvetica", fontSize=9, alignment=1, textColor=colors.grey))
    styles.add(ParagraphStyle("DocTitle", fontName="Helvetica-Bold", fontSize=12, alignment=1))
    styles.add(ParagraphStyle("Info", fontName="Helvetica", fontSize=10))
    return styles


@router.get("/report-card/{sid}/pdf")
async def report_card_pdf(sid: str, user=Depends(get_current_user)):
    student = await db.students.find_one({"id": sid, "deleted_at": None})
    if not student:
        raise HTTPException(404, "Student not found")
    student = clean(student)
    school = await _school()
    cls = await db.classes.find_one({"id": student.get("class_id")})
    grades = await db.grades.find({"student_id": sid, "deleted_at": None}).to_list(500)
    rows = [["No", "Subject", "Knowledge", "Skill", "Final", "Grade"]]
    total = 0.0; count = 0
    for i, g in enumerate(grades, 1):
        subj = await db.subjects.find_one({"id": g.get("subject_id")})
        rows.append([str(i), subj["name"] if subj else "-",
                     g.get("knowledge_score", "-"), g.get("skill_score", "-"),
                     g.get("final_score", "-"), g.get("grade", "-")])
        if g.get("final_score") is not None:
            total += g["final_score"]; count += 1
    avg = round(total / count, 2) if count else 0
    rows.append(["", "TOTAL / AVERAGE", "", "", round(total, 2), avg])

    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, topMargin=20 * mm, bottomMargin=20 * mm)
    styles = _styles(); story = []
    _header(story, styles, school, "LAPORAN HASIL BELAJAR (RAPOR)")
    info = [[f"Name: {student['full_name']}", f"Class: {cls['name'] if cls else '-'}"],
            [f"Student No: {student.get('student_number') or student.get('nis') or '-'}", f"NISN: {student.get('nisn') or '-'}"]]
    it = Table(info, colWidths=[90 * mm, 80 * mm])
    it.setStyle(TableStyle([("FONTSIZE", (0, 0), (-1, -1), 10), ("BOTTOMPADDING", (0, 0), (-1, -1), 3)]))
    story.append(it); story.append(Spacer(1, 8))
    t = Table(rows, colWidths=[12 * mm, 78 * mm, 25 * mm, 20 * mm, 18 * mm, 17 * mm])
    t.setStyle(_table_style())
    story.append(t)
    doc.build(story)
    buf.seek(0)
    return Response(content=buf.read(), media_type="application/pdf",
                    headers={"Content-Disposition": f'attachment; filename="report_card_{student["full_name"].replace(" ", "_")}.pdf"'})


@router.get("/diplomas/{sid}/transcript/pdf")
async def diploma_pdf(sid: str, user=Depends(get_current_user)):
    student = await db.students.find_one({"id": sid, "deleted_at": None})
    if not student:
        raise HTTPException(404, "Student not found")
    student = clean(student)
    school = await _school()
    diploma = await db.diplomas.find_one({"student_id": sid, "deleted_at": None})
    grades = await db.grades.find({"student_id": sid, "deleted_at": None}).to_list(500)
    agg = {}
    for g in grades:
        subj = await db.subjects.find_one({"id": g.get("subject_id")})
        name = subj["name"] if subj else "-"
        agg.setdefault(name, []).append(g.get("final_score") or 0)
    rows = [["No", "Subject", "Score"]]
    total = 0.0
    for i, (k, v) in enumerate(agg.items(), 1):
        sc = round(sum(v) / len(v), 2)
        rows.append([str(i), k, sc]); total += sc
    avg = round(total / (len(rows) - 1), 2) if len(rows) > 1 else 0
    rows.append(["", "AVERAGE", avg])

    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, topMargin=20 * mm, bottomMargin=20 * mm)
    styles = _styles(); story = []
    _header(story, styles, school, "TRANSKRIP NILAI IJAZAH")
    info = [[f"Name: {student['full_name']}", f"NISN: {student.get('nisn') or '-'}"],
            [f"Birth: {student.get('birth_place','-')}, {student.get('birth_date','-')}",
             f"Diploma No: {diploma.get('diploma_number') if diploma else '-'}"]]
    it = Table(info, colWidths=[95 * mm, 75 * mm])
    it.setStyle(TableStyle([("FONTSIZE", (0, 0), (-1, -1), 10), ("BOTTOMPADDING", (0, 0), (-1, -1), 3)]))
    story.append(it); story.append(Spacer(1, 8))
    t = Table(rows, colWidths=[15 * mm, 120 * mm, 35 * mm])
    t.setStyle(_table_style())
    story.append(t); story.append(Spacer(1, 30))
    story.append(Paragraph(f"Principal: {school.get('principal', '')}", styles["Info"]))
    doc.build(story)
    buf.seek(0)
    return Response(content=buf.read(), media_type="application/pdf",
                    headers={"Content-Disposition": f'attachment; filename="diploma_{student["full_name"].replace(" ", "_")}.pdf"'})


@router.get("/students/export/excel")
async def students_excel(user=Depends(staff), search: str = "", class_id: str = "",
                         status: str = "", gender: str = ""):
    q = {"deleted_at": None}
    if class_id: q["class_id"] = class_id
    if status: q["student_status"] = status
    if gender: q["gender"] = gender
    if search:
        q["$or"] = [{"full_name": {"$regex": search, "$options": "i"}},
                    {"nis": {"$regex": search, "$options": "i"}},
                    {"nisn": {"$regex": search, "$options": "i"}}]
    students = await db.students.find(q).sort("full_name", 1).to_list(5000)
    classes = {c["id"]: c["name"] for c in await db.classes.find({"deleted_at": None}).to_list(500)}

    wb = Workbook(); ws = wb.active; ws.title = "Students"
    headers = ["Full Name", "NIS", "NISN", "NIK", "Gender", "Class", "Birth Place",
               "Birth Date", "Religion", "Status", "Registration Type", "Phone"]
    ws.append(headers)
    for cell in ws[1]:
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill("solid", fgColor="1a6b45")
    for s in students:
        ws.append([s.get("full_name"), s.get("nis"), s.get("nisn"), s.get("nik"),
                   "Male" if s.get("gender") == "L" else "Female" if s.get("gender") == "P" else "",
                   classes.get(s.get("class_id"), ""), s.get("birth_place"), s.get("birth_date"),
                   s.get("religion"), s.get("student_status"), s.get("registration_type"), s.get("phone")])
    for col in ws.columns:
        width = max((len(str(c.value)) for c in col if c.value), default=10)
        ws.column_dimensions[col[0].column_letter].width = min(width + 3, 40)

    buf = io.BytesIO(); wb.save(buf); buf.seek(0)
    return Response(content=buf.read(),
                    media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    headers={"Content-Disposition": 'attachment; filename="students.xlsx"'})
