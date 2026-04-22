import { FirestarterApp } from "@/components/firestarter-app";
import { readAppStateFromDisk } from "@/lib/persistence";

export default async function Home() {
  const initialState = await readAppStateFromDisk();
  return <FirestarterApp initialState={initialState} />;
}
