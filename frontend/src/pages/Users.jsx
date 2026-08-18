import React from "react";
import CrudResource from "@/components/common/CrudResource";
import StatusBadge from "@/components/common/StatusBadge";
import { ROLES } from "@/lib/options";

export default function Users() {
  return (
    <CrudResource
      title="Users" subtitle="Manage system accounts" endpoint="/users" testId="users"
      searchKeys={["name", "email", "role"]}
      defaultValues={{ status: "active", role: "teacher" }}
      columns={[
        { key: "name", label: "Name" },
        { key: "email", label: "Email" },
        { key: "role", label: "Role", render: (r) => <StatusBadge value={r.role} /> },
        { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
      ]}
      fields={[
        { name: "name", label: "Name", required: true },
        { name: "email", label: "Email", required: true },
        { name: "role", label: "Role", type: "select", required: true, options: ROLES },
        { name: "password", label: "Password (leave blank to keep on edit)" },
        { name: "phone", label: "Phone" },
        { name: "status", label: "Status", type: "select", options: ["active", "inactive"] },
      ]}
    />
  );
}
