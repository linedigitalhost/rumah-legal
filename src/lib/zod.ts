import { z } from "zod";

// CSP situs tidak mengizinkan `unsafe-eval`. Tanpa opsi ini zod v4 mendeteksi dukungan JIT dengan
// mencoba `Function("")` di browser, dan percobaan itu tercatat sebagai pelanggaran CSP.
// Mode jitless memberi hasil validasi yang sama tanpa kompilasi kode saat berjalan.
// Impor `z` dari modul ini, bukan langsung dari "zod", agar pengaturan ini selalu aktif.
z.config({ jitless: true });

export { z };
