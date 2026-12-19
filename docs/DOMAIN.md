# Panduan Domain & Cloudflare

Domain: **rumahlegal.com** (utama) dan **rumahlegal.my.id** (dialihkan ke domain utama).
Server: CasaOS di rumah/kantor, **tanpa membuka port router**. Akses publik lewat **Cloudflare Tunnel**.

> Langkah di dashboard Cloudflare dijalankan oleh pemilik akun. Nilai rahasia (token tunnel) jangan di-commit.

## 1. Tambahkan domain ke Cloudflare

1. Login ke dash.cloudflare.com → **Add a site** → masukkan `rumahlegal.com` → plan **Free**.
2. Ulangi untuk `rumahlegal.my.id`.
3. Di registrar masing-masing, ganti **nameserver** ke dua nameserver yang diberikan Cloudflare.
4. Tunggu status **Active** (biasanya beberapa menit sampai beberapa jam).

## 2. Cek catatan DNS yang sudah ada

Sebelum mengubah apa pun, salin dulu semua record lama (**DNS → Records**), terutama:
- **MX, TXT (SPF/DKIM/DMARC)** — untuk email. Jangan dihapus.
- **TXT verifikasi** — misalnya untuk Google Workspace atau Search Console.

Simpan daftar ini; saya perlu tahu apakah email memakai domain ini sebelum mengubah DNS.

## 3. Buat tunnel untuk server CasaOS

1. Dashboard Cloudflare → **Zero Trust** → **Networks** → **Tunnels** → **Create a tunnel** → tipe **Cloudflared**.
2. Beri nama, misalnya `rumah-legal-casaos`.
3. Pilih **Docker** dan salin token. Jalankan `cloudflared` sebagai container di CasaOS dengan token itu (`TUNNEL_TOKEN` disimpan sebagai secret di CasaOS, bukan di repo).
4. Tab **Public Hostname**, tambahkan:

| Subdomain | Domain | Service |
|-----------|--------|---------|
| *(kosong)* | `rumahlegal.com` | `http://app:3000` |
| `www` | `rumahlegal.com` | `http://app:3000` |

> `app` adalah nama service container aplikasi di docker-compose yang berada di satu jaringan dengan `cloudflared`.

Cloudflare otomatis membuat record DNS CNAME dan SSL. Tidak perlu membuka port di router.

## 4. Alihkan rumahlegal.my.id ke rumahlegal.com

Cara ini tidak memerlukan server tambahan:

1. Pada domain `rumahlegal.my.id`, buat record DNS **A** dengan nama `@` dan IP `192.0.2.1`, status **Proxied** (oranye). IP ini hanya placeholder.
2. **Rules → Redirect Rules → Create rule**:
   - Kondisi: *Hostname equals* `rumahlegal.my.id` **atau** *Hostname equals* `www.rumahlegal.my.id`
   - Aksi: **Dynamic** redirect dengan ekspresi `concat("https://rumahlegal.com", http.request.uri.path)`, status **301**, *Preserve query string* aktif. (Tipe Static membuang path.)
3. Tambahkan juga `www` sebagai record **A** proxied dengan IP yang sama.

Hasil: `rumahlegal.my.id/alamat` → `rumahlegal.com/alamat`, dan SEO tidak terbagi.

## 5. Keamanan dasar

- **SSL/TLS** → mode **Full (strict)**.
- **Always Use HTTPS** aktif.
- **Security → WAF**: biarkan default Free (managed rules).
- Aktifkan **2FA** di akun Cloudflare dan registrar.
- Jangan membagikan token tunnel. Jika bocor: **Tunnels → Refresh/Rotate token**.

## 6. Verifikasi

```bash
curl -I https://rumahlegal.com
curl -I https://rumahlegal.my.id        # harus 301 ke rumahlegal.com
```

Cek juga di browser dengan ikon gembok (SSL aktif).

## 7. Setelah website live

- Daftarkan `rumahlegal.com` di **Google Search Console** (verifikasi lewat TXT record).
- Tambahkan sitemap: `https://rumahlegal.com/sitemap.xml`.
- Pasang GA4 (Tahap 6.5).
