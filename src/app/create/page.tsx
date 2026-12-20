import React, { Suspense } from "react";
import { CreateActivityClient } from "@/components/CreateActivityClient";

export default function CreatePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl px-4 py-12 text-sm text-ink-muted">Loading...</div>}>
      <CreateActivityClient />
    </Suspense>
  );
}
