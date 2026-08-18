import React, { createContext, useContext, useState, useCallback } from "react";

const DICT = {
  en: {
    app_name: "EduManage", app_sub: "Student Management System",
    login: "Log in", logout: "Log out", email: "Email", password: "Password",
    signing_in: "Signing in...", welcome_back: "Welcome back", login_subtitle: "Sign in to your school portal",
    dashboard: "Dashboard", students: "Students", teachers: "Teachers", parents: "Parents",
    users: "Users", academic_year: "Academic Years", semesters: "Semesters", classes: "Classes",
    subjects: "Subjects", attendance: "Attendance", attendance_requests: "Attendance Requests",
    grades: "Grades", report_card: "Report Card", graduation: "Graduation", diploma: "Diploma",
    reports: "Reports", audit_logs: "Audit Logs", settings: "Settings", notifications: "Notifications",
    academic: "Academic", my_classes: "My Classes", my_profile: "My Profile", my_children: "My Children",
    submit_request: "Submit Request", academic_history: "Academic History",
    add: "Add", edit: "Edit", delete: "Delete", save: "Save", cancel: "Cancel", search: "Search",
    actions: "Actions", status: "Status", name: "Name", role: "Role", approve: "Approve",
    reject: "Reject", pending: "Pending", approved: "Approved", rejected: "Rejected",
    total_students: "Total Students", active_students: "Active Students", new_students: "New Students",
    transferred_students: "Transferred", graduated_students: "Graduated", total_teachers: "Teachers",
    total_classes: "Classes", pending_requests: "Pending Requests", present_today: "Present Today",
    view: "View", profile: "Profile", loading: "Loading...", no_data: "No data available",
    confirm_delete: "Are you sure you want to delete this record?", save_success: "Saved successfully",
    delete_success: "Deleted successfully", print: "Print", download_pdf: "Download PDF",
    finalize: "Finalize", draft: "Draft", finalized: "Finalized", record_attendance: "Record Attendance",
    mark_all_read: "Mark all read", welcome: "Welcome",
    promotion: "Promotion", attendance_trends: "Attendance Trends", documents: "Documents",
    upload: "Upload", download: "Download", export_excel: "Export Excel",
    weekly: "Weekly", monthly: "Monthly", daily: "Daily", run: "Run",
    promote: "Promote to next grade", graduate: "Graduate class",
    from_class: "From Class", to_class: "To Class", doc_type: "Document Type",
  },
  id: {
    app_name: "EduManage", app_sub: "Sistem Manajemen Siswa",
    login: "Masuk", logout: "Keluar", email: "Email", password: "Kata Sandi",
    signing_in: "Sedang masuk...", welcome_back: "Selamat Datang", login_subtitle: "Masuk ke portal sekolah Anda",
    dashboard: "Dasbor", students: "Siswa", teachers: "Guru", parents: "Orang Tua",
    users: "Pengguna", academic_year: "Tahun Ajaran", semesters: "Semester", classes: "Kelas",
    subjects: "Mata Pelajaran", attendance: "Presensi", attendance_requests: "Permohonan Presensi",
    grades: "Nilai", report_card: "Rapor", graduation: "Kelulusan", diploma: "Ijazah",
    reports: "Laporan", audit_logs: "Log Audit", settings: "Pengaturan", notifications: "Notifikasi",
    academic: "Akademik", my_classes: "Kelas Saya", my_profile: "Profil Saya", my_children: "Anak Saya",
    submit_request: "Ajukan Permohonan", academic_history: "Riwayat Akademik",
    add: "Tambah", edit: "Ubah", delete: "Hapus", save: "Simpan", cancel: "Batal", search: "Cari",
    actions: "Aksi", status: "Status", name: "Nama", role: "Peran", approve: "Setujui",
    reject: "Tolak", pending: "Menunggu", approved: "Disetujui", rejected: "Ditolak",
    total_students: "Total Siswa", active_students: "Siswa Aktif", new_students: "Siswa Baru",
    transferred_students: "Pindah", graduated_students: "Lulus", total_teachers: "Guru",
    total_classes: "Kelas", pending_requests: "Permohonan Menunggu", present_today: "Hadir Hari Ini",
    view: "Lihat", profile: "Profil", loading: "Memuat...", no_data: "Tidak ada data",
    confirm_delete: "Apakah Anda yakin ingin menghapus data ini?", save_success: "Berhasil disimpan",
    delete_success: "Berhasil dihapus", print: "Cetak", download_pdf: "Unduh PDF",
    finalize: "Finalisasi", draft: "Draf", finalized: "Final", record_attendance: "Catat Presensi",
    mark_all_read: "Tandai sudah dibaca", welcome: "Selamat datang",
    promotion: "Kenaikan Kelas", attendance_trends: "Tren Presensi", documents: "Dokumen",
    upload: "Unggah", download: "Unduh", export_excel: "Ekspor Excel",
    weekly: "Mingguan", monthly: "Bulanan", daily: "Harian", run: "Jalankan",
    promote: "Naikkan ke kelas berikutnya", graduate: "Luluskan kelas",
    from_class: "Dari Kelas", to_class: "Ke Kelas", doc_type: "Jenis Dokumen",
  },
};

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem("lang") || "id");
  const toggle = useCallback(() => {
    setLang((l) => {
      const next = l === "id" ? "en" : "id";
      localStorage.setItem("lang", next);
      return next;
    });
  }, []);
  const t = useCallback((key) => (DICT[lang] && DICT[lang][key]) || DICT.en[key] || key, [lang]);
  return <I18nContext.Provider value={{ lang, t, toggle }}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
