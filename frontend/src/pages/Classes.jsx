import React from "react";
import CrudResource from "@/components/common/CrudResource";
import StatusBadge from "@/components/common/StatusBadge";
import { useAuth } from "@/context/AuthContext";

export default function Classes() {
  const { user } = useAuth();
  return (
    <CrudResource
      title="Classes" subtitle="Kelas" endpoint="/classes" testId="classes"
      searchKeys={["name", "grade_level"]}
      canWrite={user.role === "admin"}
      defaultValues={{ status: "active", capacity: 30 }}
      columns={[
        { key: "name", label: "Class" },
        { key: "grade_level", label: "Grade" },
        { key: "homeroom_teacher_name", label: "Homeroom Teacher" },
        { key: "student_count", label: "Students" },
        { key: "capacity", label: "Capacity" },
        { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
      ]}
      fields={[
        { name: "grade_level", label: "Grade Level", required: true },
        { name: "name", label: "Class Name (e.g. 1A)", required: true },
        { name: "academic_year_id", label: "Academic Year", type: "select", optionsFrom: { endpoint: "/academic-years", label: "name" } },
        { name: "homeroom_teacher_id", label: "Homeroom Teacher", type: "select", optionsFrom: { endpoint: "/teachers", label: "full_name" } },
        { name: "capacity", label: "Capacity", type: "number" },
        { name: "status", label: "Status", type: "select", options: ["active", "inactive"] },
      ]}
    />
  );
}
