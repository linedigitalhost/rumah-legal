# Alur Kerja Multi-Agent (Claude Code · Codex · Antigravity)

Tujuan: tiga agent bisa bekerja di repo yang sama **tanpa saling menimpa**, dan siapa pun bisa melanjutkan pekerjaan agent lain.

## 1. Tiga Lapis Integrasi

| Lapis | Alat | Fungsi |
|-------|------|--------|
| **Aturan** | `AGENTS.md` (+ `CLAUDE.md`, `GEMINI.md` yang menunjuk ke sana) | Semua agent membaca aturan yang sama |
| **Koordinasi** | GitHub Issues + label + `docs/PROGRESS.md` | Siapa mengerjakan apa, status, catatan serah terima |
| **Penjaga mutu** | Pull Request + GitHub Actions CI | Kode dari agent mana pun harus lulus pemeriksaan yang sama sebelum masuk `main` |

| Agent | Membaca aturan dari |
|-------|---------------------|
| Codex (CLI, IDE, cloud) | `AGENTS.md` |
| Claude Code | `CLAUDE.md` → mengimpor `AGENTS.md` |
| Antigravity | `GEMINI.md` → menunjuk ke `AGENTS.md` (Antigravity juga bisa membaca `AGENTS.md` langsung) |

## 2. Siklus Satu Task

```
1. Issue        → buat dari template "Task", isi: kode task (mis. T1.4), tier, agent, kriteria selesai
2. Klaim        → beri label  agent:<nama>  +  status:in-progress ; tulis di PROGRESS.md
3. Branch       → feat/t1.4-form-kontak   (dari main terbaru)
4. Kerjakan     → commit kecil-kecil, trailer Agent/Model wajib
5. Cek lokal    → npm run lint && npm run typecheck && npm run build
6. PR           → template PR, tautkan "Closes #<issue>", isi catatan serah terima
7. CI           → harus hijau
8. Review       → oleh pemilik repo, atau agent LAIN untuk task tier A
9. Merge        → squash merge ke main  → image Docker otomatis dibangun
10. Update      → PROGRESS.md dicentang (bisa di PR yang sama)
```

## 3. Mencegah Bentrok

- **Satu task = satu branch = satu agent.** Jangan dua agent di branch yang sama.
- Task yang berjalan paralel harus menyentuh **file berbeda**. Lihat kolom paralel di `PLANNING.md`.
- File bersama yang rawan bentrok — **hanya diubah oleh task yang memang untuk itu**:
  - `prisma/schema.prisma` → task skema (tier A). Agent lain yang butuh kolom baru: tulis di PR/issue, jangan ubah sendiri.
  - `tailwind.config.*` / token desain → task design system.
  - `package.json` → boleh tambah dependensi, tapi sebutkan di PR.
- Sebelum buka PR: `git fetch origin && git rebase origin/main`.

## 4. Label GitHub

| Label | Arti |
|-------|------|
| `stage:0` … `stage:7` | Tahap |
| `tier:A` `tier:B` `tier:C` | Berat / sedang / ringan (menentukan model) |
| `agent:claude` `agent:codex` `agent:antigravity` | Siapa yang mengerjakan |
| `status:ready` `status:in-progress` `status:review` `status:blocked` | Status |

## 5. Cara Memulai di Tiap Alat

**Claude Code** (CLI / desktop)
```bash
git clone <url-repo> && cd rumah-legal
claude
# lalu: "Kerjakan issue #12 (T1.4) sesuai AGENTS.md"
```

**Codex**
- CLI / IDE: buka folder repo, beri perintah yang sama — Codex otomatis membaca `AGENTS.md`.
- Codex Cloud: hubungkan repo GitHub di pengaturan Codex, pilih task, Codex membuka PR sendiri.

**Antigravity**
- Clone repo, buka folder sebagai workspace, minta agent: "Baca GEMINI.md lalu kerjakan issue #12".
- Manfaatkan browser bawaan untuk memeriksa tampilan halaman sebelum commit.

## 6. Serah Terima Antar Agent

Bila sebuah task belum selesai dan dilanjutkan agent lain, agent lama **wajib** menulis di `docs/PROGRESS.md` → *Log Serah Terima*:
apa yang sudah dibuat, apa yang belum, file yang disentuh, keputusan yang diambil, dan masalah yang diketahui.
Agent baru membaca entri itu sebelum mulai, lalu melanjutkan di **branch yang sama** setelah agent lama berhenti.

## 7. Pemeriksaan Otomatis di Setiap PR

| Job | Isi |
|-----|-----|
| `Lint, typecheck, build` | cek file rahasia/PDF, format, lint, typecheck, build, test, dan **skema Prisma vs migrasi** (gagal bila `schema.prisma` diubah tanpa file migrasi) |
| `Docker build (tanpa push)` | memastikan Dockerfile tetap bisa dibangun |

Kedua job harus hijau sebelum merge. Disarankan mengaktifkan *branch protection* di `main` (Settings → Branches) dengan kedua job sebagai *required status checks*.

## 8. Deploy (CasaOS)

- Merge ke `main` → Actions membangun image `ghcr.io/linedigitalhost/rumah-legal:main` (+ `sha-<7>`) untuk uji.
- Tag git `v1.0.0` → image `:1.0.0`, `:1.0`, dan `:latest` (rilis resmi; dipakai produksi & rollback).
- Detail: [DEPLOY.md](DEPLOY.md).
- CasaOS menarik image (manual atau Watchtower). Tidak ada agent yang perlu akses ke server CasaOS.
