import React from "react";
import CrudResource from "@/components/common/CrudResource";
import StatusBadge from "@/components/common/StatusBadge";
import { useAuth } from "@/context/AuthContext";

export default function Subjects() {
  const { user } = useAuth();
  return (
    <CrudResource
      title="Subjects" subtitle="Mata Pelajaran" endpoint="/subjects" testId="subjects"
      searchKeys={["name", "code"]}
      canWrite={user.role === "admin"}
      defaultValues={{ status: "active" }}
      columns={[
        { key: "code", label: "Code" },
        { key: "name", label: "Name" },
        { key: "subject_group", label: "Group" },
        { key: "grade_level", label: "Grade" },
        { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
      ]}
      fields={[
        { name: "code", label: "Subject Code", required: true },
        { name: "name", label: "Subject Name", required: true },
        { name: "subject_group", label: "Group (e.g. Kelompok A)" },
        { name: "grade_level", label: "Grade Level" },
        { name: "status", label: "Status", type: "select", options: ["active", "inactive"] },
      ]}
    />
  );
}
