import { promises as fs } from "node:fs";
import path from "node:path";
import { initializeState } from "@/lib/logic";
import type { AppState } from "@/lib/types";

const dataDirectory = path.join(process.cwd(), "data");
const dataFile = path.join(dataDirectory, "firestarter-state.json");

export function getAppStateFilePath(): string {
  return dataFile;
}

export async function readAppStateFromDisk(): Promise<AppState> {
  try {
    const raw = await fs.readFile(dataFile, "utf8");
    return initializeState(JSON.parse(raw) as AppState);
  } catch {
    const initialState = initializeState();
    await writeAppStateToDisk(initialState);
    return initialState;
  }
}

export async function writeAppStateToDisk(state: AppState): Promise<AppState> {
  const normalizedState = initializeState(state);
  await fs.mkdir(dataDirectory, { recursive: true });
  await fs.writeFile(dataFile, `${JSON.stringify(normalizedState, null, 2)}\n`, "utf8");
  return normalizedState;
}
