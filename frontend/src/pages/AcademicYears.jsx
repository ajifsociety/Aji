import React from "react";
import CrudResource from "@/components/common/CrudResource";
import StatusBadge from "@/components/common/StatusBadge";

export default function AcademicYears() {
  return (
    <CrudResource
      title="Academic Years" subtitle="Tahun Ajaran" endpoint="/academic-years" testId="years"
      searchKeys={["name", "code"]}
      defaultValues={{ status: "inactive" }}
      columns={[
        { key: "name", label: "Name" },
        { key: "code", label: "Code" },
        { key: "start_date", label: "Start" },
        { key: "end_date", label: "End" },
        { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
      ]}
      fields={[
        { name: "name", label: "Name (e.g. 2026/2027)", required: true },
        { name: "code", label: "Code" },
        { name: "start_date", label: "Start Date", type: "date" },
        { name: "end_date", label: "End Date", type: "date" },
        { name: "status", label: "Status", type: "select", options: ["active", "inactive"] },
      ]}
    />
  );
}
