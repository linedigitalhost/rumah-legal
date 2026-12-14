import "server-only";

import { createReadStream } from "node:fs";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

import type { StorageDriver } from "@/server/storage";

/** File disimpan di folder lokal (volume Docker /data/files, ADR 0004). */
export class LocalStorageDriver implements StorageDriver {
  private readonly root: string;

  constructor(root: string) {
    this.root = path.resolve(/* turbopackIgnore: true */ root);
  }

  // Kunci dibuat oleh server, tetapi tetap dipastikan tidak keluar dari folder penyimpanan.
  private resolve(key: string): string {
    const target = path.resolve(/* turbopackIgnore: true */ this.root, key);
    if (!target.startsWith(this.root + path.sep)) throw new Error("Kunci penyimpanan tidak sah.");
    return target;
  }

  async put(key: string, data: Uint8Array) {
    const target = this.resolve(key);
    await mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
    // wx: tidak pernah menimpa file yang sudah ada.
    await writeFile(target, data, { flag: "wx", mode: 0o600 });
  }

  async getStream(key: string) {
    return createReadStream(this.resolve(key));
  }

  async delete(key: string) {
    await rm(this.resolve(key), { force: true });
  }

  async exists(key: string) {
    try {
      return (await stat(this.resolve(key))).isFile();
    } catch {
      return false;
    }
  }
}
