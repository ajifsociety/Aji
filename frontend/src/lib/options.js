// Dapodik options + navigation config
export const GENDER = [
  { value: "L", label: "Laki-laki / Male" },
  { value: "P", label: "Perempuan / Female" },
];

export const RELIGION = ["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Konghucu", "Kepercayaan"];

export const CITIZENSHIP = ["WNI", "WNA"];

export const SPECIAL_NEEDS = [
  "None", "Blind", "Deaf", "Mild Intellectual Disability", "Moderate Intellectual Disability",
  "Mild Physical Disability", "Moderate Physical Disability", "Behavioral Disability",
  "Speech Disability", "Multiple Disability", "Hyperactive", "Gifted", "Talented",
  "Learning Difficulty", "Drug-related", "Indigo", "Down Syndrome", "Autism",
];

export const LIVING = ["With Parents", "Guardian", "Boarding House", "Dormitory", "Orphanage"];

export const TRANSPORT = ["Jalan Kaki", "Sepeda", "Sepeda Motor", "Mobil Pribadi",
  "Angkutan Umum", "Jemputan Sekolah", "Kereta Api", "Perahu", "Lainnya"];

export const EDUCATION = ["Tidak Sekolah", "SD Sederajat", "SMP Sederajat", "SMA Sederajat",
  "D1", "D2", "D3", "S1", "S2", "S3"];

export const OCCUPATION = ["Tidak Bekerja", "Nelayan", "Petani", "Peternak", "PNS/TNI/Polri",
  "Karyawan Swasta", "Pedagang Kecil", "Pedagang Besar", "Wiraswasta", "Wirausaha",
  "Buruh", "Pensiunan", "Lainnya"];

export const INCOME = ["Kurang dari Rp. 500,000", "Rp. 500,000 - Rp. 999,999",
  "Rp. 1,000,000 - Rp. 1,999,999", "Rp. 2,000,000 - Rp. 4,999,999",
  "Rp. 5,000,000 - Rp. 20,000,000", "Lebih dari Rp. 20,000,000", "Tidak Berpenghasilan"];

export const REGISTRATION_TYPE = ["New Student", "Transfer Student", "Returning Student"];

export const EXIT_REASON = ["Transfer", "Expelled", "Withdrawn", "Dropped Out", "Deceased", "Missing"];

export const STUDENT_STATUS = ["active", "inactive", "transferred", "graduated"];

export const ATTENDANCE_STATUS = ["Present", "Permission", "Sick", "Absent", "Dispensation"];

export const REQUEST_TYPE = ["Permission", "Sick", "Absent"];

export const ROLES = ["admin", "teacher", "student", "parent"];

// Sidebar nav per role. key maps to i18n; path is route.
export const NAV = {
  admin: [
    { key: "dashboard", path: "/", icon: "LayoutDashboard" },
    { key: "students", path: "/students", icon: "GraduationCap" },
    { key: "teachers", path: "/teachers", icon: "Users" },
    { key: "parents", path: "/parents", icon: "UserRound" },
    { key: "academic_year", path: "/academic-years", icon: "CalendarRange" },
    { key: "semesters", path: "/semesters", icon: "CalendarDays" },
    { key: "classes", path: "/classes", icon: "School" },
    { key: "subjects", path: "/subjects", icon: "BookOpen" },
    { key: "promotion", path: "/promotion", icon: "TrendingUp" },
    { key: "attendance", path: "/attendance", icon: "ClipboardCheck" },
    { key: "attendance_trends", path: "/attendance-trends", icon: "LineChart" },
    { key: "attendance_requests", path: "/attendance-requests", icon: "MailQuestion" },
    { key: "grades", path: "/grades", icon: "ClipboardList" },
    { key: "graduation", path: "/graduation", icon: "Award" },
    { key: "diploma", path: "/diploma", icon: "ScrollText" },
    { key: "reports", path: "/reports", icon: "BarChart3" },
    { key: "users", path: "/users", icon: "ShieldCheck" },
    { key: "settings", path: "/settings", icon: "Settings" },
    { key: "audit_logs", path: "/audit-logs", icon: "History" },
  ],
  teacher: [
    { key: "dashboard", path: "/", icon: "LayoutDashboard" },
    { key: "my_classes", path: "/classes", icon: "School" },
    { key: "students", path: "/students", icon: "GraduationCap" },
    { key: "attendance", path: "/attendance", icon: "ClipboardCheck" },
    { key: "attendance_trends", path: "/attendance-trends", icon: "LineChart" },
    { key: "attendance_requests", path: "/attendance-requests", icon: "MailQuestion" },
    { key: "grades", path: "/grades", icon: "ClipboardList" },
    { key: "notifications", path: "/notifications", icon: "Bell" },
  ],
  student: [
    { key: "dashboard", path: "/", icon: "LayoutDashboard" },
    { key: "my_profile", path: "/my-profile", icon: "UserRound" },
    { key: "attendance", path: "/my-attendance", icon: "ClipboardCheck" },
    { key: "report_card", path: "/my-report-card", icon: "ScrollText" },
    { key: "notifications", path: "/notifications", icon: "Bell" },
  ],
  parent: [
    { key: "dashboard", path: "/", icon: "LayoutDashboard" },
    { key: "my_children", path: "/my-children", icon: "GraduationCap" },
    { key: "submit_request", path: "/submit-request", icon: "MailPlus" },
    { key: "attendance_requests", path: "/my-requests", icon: "ListChecks" },
    { key: "notifications", path: "/notifications", icon: "Bell" },
  ],
};
