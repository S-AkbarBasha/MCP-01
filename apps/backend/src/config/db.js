import { readStore } from "../storage/jsonStore.js";
import { env } from "./env.js";

export async function connectDB() {
  await readStore();
  console.log(`Local JSON storage ready at ${env.dataFile}`);
}

export async function disconnectDB() {
  return undefined;
}
