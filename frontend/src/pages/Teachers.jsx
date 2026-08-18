import React from "react";
import CrudResource from "@/components/common/CrudResource";
import StatusBadge from "@/components/common/StatusBadge";
import { GENDER } from "@/lib/options";

export default function Teachers() {
  return (
    <CrudResource
      title="Teachers" subtitle="Guru" endpoint="/teachers" testId="teachers"
      searchKeys={["full_name", "nip", "subject"]}
      defaultValues={{ status: "active", create_account: false }}
      columns={[
        { key: "full_name", label: "Name" },
        { key: "nip", label: "NIP" },
        { key: "subject", label: "Subject" },
        { key: "phone", label: "Phone" },
        { key: "status", label: "Status", render: (r) => <StatusBadge value={r.status} /> },
      ]}
      fields={[
        { name: "full_name", label: "Full Name", required: true },
        { name: "nip", label: "NIP" },
        { name: "gender", label: "Gender", type: "select", options: GENDER },
        { name: "email", label: "Email" },
        { name: "phone", label: "Phone" },
        { name: "subject", label: "Subject" },
        { name: "address", label: "Address", type: "textarea" },
        { name: "status", label: "Status", type: "select", options: ["active", "inactive"] },
        { name: "create_account", label: "Create login account", type: "switch" },
        { name: "password", label: "Account password (default: teacher123)" },
      ]}
    />
  );
}
