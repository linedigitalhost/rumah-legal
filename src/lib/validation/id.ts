/** Memeriksa apakah nilai berbentuk ID string valid (bukan objek filter atau whitespace). */
export function isValidRecordId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 40 && !/\s/.test(value);
}
