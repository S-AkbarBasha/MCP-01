import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import { env } from "../config/env.js";

const EMPTY_STORE = {
  users: [],
  complaints: [],
  activityLogs: [],
};

let writeChain = Promise.resolve();

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function ensureStoreDirectory() {
  const directory = path.dirname(env.dataFile);
  if (!fs.existsSync(directory)) {
    fs.mkdirSync(directory, { recursive: true });
  }
}

export async function readStore() {
  ensureStoreDirectory();

  try {
    const raw = await fsp.readFile(env.dataFile, "utf8");
    if (!raw.trim()) {
      return clone(EMPTY_STORE);
    }

    return {
      ...clone(EMPTY_STORE),
      ...JSON.parse(raw),
    };
  } catch (error) {
    if (error.code === "ENOENT") {
      await writeStore(clone(EMPTY_STORE));
      return clone(EMPTY_STORE);
    }

    throw error;
  }
}

export async function writeStore(store) {
  ensureStoreDirectory();
  const payload = `${JSON.stringify(store, null, 2)}\n`;
  await fsp.writeFile(env.dataFile, payload, "utf8");
}

export async function mutateStore(mutator) {
  writeChain = writeChain.then(async () => {
    const store = await readStore();
    const result = await mutator(store);
    await writeStore(store);
    return result;
  }, async () => {
    const store = await readStore();
    const result = await mutator(store);
    await writeStore(store);
    return result;
  });

  return writeChain;
}
