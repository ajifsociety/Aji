"""Pydantic request/response models."""
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Any, Dict


# ---------------- Auth ----------------
class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class RegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str = Field(min_length=6)
    role: str = "student"

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: Optional[str] = "welcome123"
    role: str
    phone: Optional[str] = None
    status: str = "active"

class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    password: Optional[str] = None
    role: Optional[str] = None
    phone: Optional[str] = None
    status: Optional[str] = None


# ---------------- Academics ----------------
class AcademicYearCreate(BaseModel):
    name: str
    code: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    status: str = "inactive"

class SemesterCreate(BaseModel):
    academic_year_id: str
    name: str
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    status: str = "inactive"

class ClassCreate(BaseModel):
    grade_level: str
    name: str
    academic_year_id: str
    homeroom_teacher_id: Optional[str] = None
    capacity: int = 30
    status: str = "active"

class SubjectCreate(BaseModel):
    code: str
    name: str
    subject_group: Optional[str] = None
    grade_level: Optional[str] = None
    status: str = "active"


# ---------------- People ----------------
class TeacherCreate(BaseModel):
    full_name: str
    nip: Optional[str] = None
    gender: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    subject: Optional[str] = None
    address: Optional[str] = None
    status: str = "active"
    create_account: bool = False
    password: Optional[str] = None
    model_config = {"extra": "allow"}


class ParentCreate(BaseModel):
    full_name: str
    relationship: str = "father"  # father | mother | guardian
    nik: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[EmailStr] = None
    occupation: Optional[str] = None
    address: Optional[str] = None
    student_ids: List[str] = []
    create_account: bool = False
    password: Optional[str] = None
    model_config = {"extra": "allow"}


# ---------------- Student (flexible Dapodik) ----------------
class StudentCreate(BaseModel):
    # identity
    full_name: str
    gender: str
    nis: Optional[str] = None
    nisn: Optional[str] = None
    nik: Optional[str] = None
    kk_number: Optional[str] = None
    birth_place: Optional[str] = None
    birth_date: Optional[str] = None
    birth_certificate_number: Optional[str] = None
    religion: Optional[str] = None
    citizenship: Optional[str] = "WNI"
    country: Optional[str] = None
    photo_url: Optional[str] = None
    special_needs: Optional[str] = "None"
    # address
    street_address: Optional[str] = None
    rt: Optional[str] = None
    rw: Optional[str] = None
    hamlet: Optional[str] = None
    village: Optional[str] = None
    district: Optional[str] = None
    city: Optional[str] = None
    province: Optional[str] = None
    postal_code: Optional[str] = None
    latitude: Optional[str] = None
    longitude: Optional[str] = None
    # living
    living_arrangement: Optional[str] = None
    transportation: Optional[str] = None
    child_order: Optional[int] = None
    number_of_siblings: Optional[int] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    # KIP/PIP
    has_kip: Optional[bool] = False
    kip_number: Optional[str] = None
    continue_kip: Optional[bool] = False
    pip_reject_reason: Optional[str] = None
    pip_info: Optional[str] = None
    # periodic
    height: Optional[float] = None
    weight: Optional[float] = None
    head_circumference: Optional[float] = None
    distance_to_school: Optional[float] = None
    travel_time: Optional[str] = None
    # registration
    registration_type: Optional[str] = "New Student"
    student_number: Optional[str] = None
    admission_date: Optional[str] = None
    previous_school: Optional[str] = None
    initial_class: Optional[str] = None
    registration_status: Optional[str] = "active"
    # relations
    class_id: Optional[str] = None
    academic_year_id: Optional[str] = None
    student_status: Optional[str] = "active"
    # parents (inline optional)
    father: Optional[Dict[str, Any]] = None
    mother: Optional[Dict[str, Any]] = None
    guardian: Optional[Dict[str, Any]] = None
    # account
    create_account: bool = False
    password: Optional[str] = None

    model_config = {"extra": "allow"}

class StudentUpdate(BaseModel):
    model_config = {"extra": "allow"}


# ---------------- Attendance ----------------
class AttendanceCreate(BaseModel):
    student_id: str
    date: str
    status: str  # Present | Permission | Sick | Absent | Dispensation
    class_id: Optional[str] = None
    note: Optional[str] = None

class AttendanceRequestCreate(BaseModel):
    student_id: str
    request_type: str  # Permission | Sick | Absent
    date: str
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    reason: Optional[str] = None
    description: Optional[str] = None
    parent_contact: Optional[str] = None
    document_url: Optional[str] = None

class RequestAction(BaseModel):
    reason: Optional[str] = None


# ---------------- Grades / Graduation / Diploma ----------------
class GradeCreate(BaseModel):
    student_id: str
    subject_id: str
    academic_year_id: str
    semester_id: str
    class_id: Optional[str] = None
    knowledge_score: Optional[float] = None
    skill_score: Optional[float] = None
    final_score: Optional[float] = None
    grade: Optional[str] = None
    description: Optional[str] = None
    status: str = "Draft"

class GraduationCreate(BaseModel):
    student_id: str
    status: str = "Passed"
    graduation_date: Optional[str] = None
    graduation_year: Optional[str] = None
    final_average: Optional[float] = None
    exam_number: Optional[str] = None
    notes: Optional[str] = None

class DiplomaCreate(BaseModel):
    student_id: str
    diploma_number: Optional[str] = None
    graduation_date: Optional[str] = None
    print_date: Optional[str] = None
    collection_date: Optional[str] = None
    principal: Optional[str] = None
    principal_nip: Optional[str] = None
    scores: Optional[List[Dict[str, Any]]] = None
    total_score: Optional[float] = None
    average_score: Optional[float] = None
