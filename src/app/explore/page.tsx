import React from "react";
import { ExploreClient } from "@/components/ExploreClient";
import { getActivitySummaries } from "@/lib/queries";
import type { ActivitySummaryDTO } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ExplorePage() {
  let activities: ActivitySummaryDTO[] = [];

  try {
    activities = await getActivitySummaries();
  } catch (err) {
    console.error("Failed to fetch activities on /explore:", err);
  }

  return <ExploreClient activities={activities} mode="explore" />;
}
