import type { Metadata } from "next";

import { AuthCard } from "@/components/auth/auth-card";
import { SignUpForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Daftar Akun" };

export default function SignUpPage() {
  return (
    <AuthCard title="Daftar akun klien" intro="Akun digunakan untuk memantau layanan Anda.">
      <SignUpForm />
    </AuthCard>
  );
}
