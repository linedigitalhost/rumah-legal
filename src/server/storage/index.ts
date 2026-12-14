import "server-only";

import type { Readable } from "node:stream";

import { LocalStorageDriver } from "@/server/storage/local";

// Semua akses file lewat interface ini (ADR 0004), agar kelak bisa pindah ke object storage.
export interface StorageDriver {
  put(key: string, data: Uint8Array): Promise<void>;
  getStream(key: string): Promise<Readable>;
  delete(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
}

let instance: StorageDriver | undefined;

export function getStorage(): StorageDriver {
  instance ??= new LocalStorageDriver(process.env.STORAGE_DIR || "./.data/files");
  return instance;
}
