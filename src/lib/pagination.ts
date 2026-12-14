const MAX_PAGE = 10_000;

/** Nomor halaman dari URL menjadi bilangan bulat 1..10000 (angka raksasa membuat query gagal). */
export function clampPage(value: number | undefined): number {
  const page = Math.trunc(value ?? 1);
  return Number.isFinite(page) ? Math.min(Math.max(page, 1), MAX_PAGE) : 1;
}
