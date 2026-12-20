import React from "react";
import { ExploreClient } from "@/components/ExploreClient";
import { getActivitySummaries } from "@/lib/queries";
import type { ActivitySummaryDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let activities: ActivitySummaryDTO[] = [];

  try {
    activities = await getActivitySummaries();
  } catch (err) {
    console.error("Failed to fetch activities on home page:", err);
  }

  return <ExploreClient activities={activities} />;
}
