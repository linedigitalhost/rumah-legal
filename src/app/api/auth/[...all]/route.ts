import { connection } from "next/server";

import { getAuth } from "@/server/auth";

// Endpoint Better Auth (tautan verifikasi & reset sandi lewat sini).
async function handler(request: Request) {
  await connection();
  return getAuth().handler(request);
}

export { handler as GET, handler as POST };
