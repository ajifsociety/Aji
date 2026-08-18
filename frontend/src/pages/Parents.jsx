import React from "react";
import CrudResource from "@/components/common/CrudResource";
import StatusBadge from "@/components/common/StatusBadge";
import { OCCUPATION, EDUCATION, INCOME } from "@/lib/options";

export default function Parents() {
  return (
    <CrudResource
      title="Parents / Guardians" subtitle="Orang Tua / Wali" endpoint="/parents" testId="parents"
      searchKeys={["full_name", "nik", "phone"]}
      defaultValues={{ relationship: "father", create_account: false }}
      columns={[
        { key: "full_name", label: "Name" },
        { key: "relationship", label: "Relationship", render: (r) => <StatusBadge value={r.relationship} /> },
        { key: "children", label: "Children", render: (r) => (r.children || []).join(", ") || "-" },
        { key: "phone", label: "Phone" },
        { key: "occupation", label: "Occupation" },
      ]}
      fields={[
        { name: "full_name", label: "Full Name", required: true },
        { name: "relationship", label: "Relationship", type: "select", required: true, options: ["father", "mother", "guardian"] },
        { name: "nik", label: "NIK" },
        { name: "phone", label: "Phone" },
        { name: "email", label: "Email" },
        { name: "education", label: "Education", type: "select", options: EDUCATION },
        { name: "occupation", label: "Occupation", type: "select", options: OCCUPATION },
        { name: "income", label: "Monthly Income", type: "select", options: INCOME },
        { name: "address", label: "Address", type: "textarea" },
        { name: "create_account", label: "Create parent login account", type: "switch" },
        { name: "password", label: "Account password (default: parent123)" },
      ]}
    />
  );
}
