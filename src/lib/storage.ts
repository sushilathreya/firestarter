import { initializeState } from "@/lib/logic";
import type { AppState } from "@/lib/types";

export async function loadAppState(): Promise<AppState> {
  try {
    const response = await fetch("/api/state", {
      cache: "no-store",
    });

    if (!response.ok) {
      return initializeState();
    }

    return initializeState((await response.json()) as AppState);
  } catch {
    return initializeState();
  }
}

export async function saveAppState(state: AppState) {
  await fetch("/api/state", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(state),
  });
}
