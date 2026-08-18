import React from "react";
import CrudResource from "@/components/common/CrudResource";
import StatusBadge from "@/components/common/StatusBadge";

export default function Semesters() {
  return (
    <CrudResource
      title="Semesters" subtitle="Semester" endpoint="/semesters" testId="semesters"
      searchKeys={["name"]}
      defaultValues={{ status: "inactive" }}
      columns={[
        { key: "name", label: "Name" },
        { key: "start_date", label: "Start" },
        { key: "end_date", label: "End" },
        { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
      ]}
      fields={[
        { name: "academic_year_id", label: "Academic Year", type: "select", required: true,
          optionsFrom: { endpoint: "/academic-years", label: "name" } },
        { name: "name", label: "Semester Name", type: "select", required: true, options: ["Semester 1", "Semester 2"] },
        { name: "start_date", label: "Start Date", type: "date" },
        { name: "end_date", label: "End Date", type: "date" },
        { name: "status", label: "Status", type: "select", options: ["active", "inactive"] },
      ]}
    />
  );
}
