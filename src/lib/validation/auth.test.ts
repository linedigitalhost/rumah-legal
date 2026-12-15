import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  fieldErrors,
  PASSWORD_MIN,
  resetSchema,
  signInSchema,
  signUpSchema,
  totpSchema,
} from "./auth";

describe("validasi autentikasi", () => {
  it("menormalkan email tanpa mengubah kata sandi pada saat masuk", () => {
    const credentials = { email: "  Klien@Example.com  ", password: " sandi lama " };
    assert.deepEqual(signInSchema.parse(credentials), {
      email: "klien@example.com",
      password: credentials.password,
    });
  });

  it("memerlukan persetujuan eksplisit untuk pendaftaran", () => {
    const input = { name: "  Klien Uji  ", email: "Klien@Example.com" };
    assert.equal(signUpSchema.safeParse(input).success, false);
    assert.equal(signUpSchema.safeParse({ ...input, consent: "" }).success, false);
    assert.deepEqual(signUpSchema.parse({ ...input, consent: "on" }), {
      name: "Klien Uji",
      email: "klien@example.com",
      consent: "on",
    });
  });

  it("mewajibkan token reset dan panjang minimum kata sandi baru", () => {
    const password = "a".repeat(PASSWORD_MIN);
    assert.equal(
      resetSchema.safeParse({ token: "uji", password, confirm: password }).success,
      true,
    );
    const short = password.slice(1);
    assert.equal(
      resetSchema.safeParse({ token: "uji", password: short, confirm: short }).success,
      false,
    );
    assert.equal(resetSchema.safeParse({ token: "", password, confirm: password }).success, false);
  });

  it("mengaitkan kegagalan konfirmasi kata sandi ke kolom konfirmasi", () => {
    const result = resetSchema.safeParse({
      token: "uji",
      password: "SandiBaru123",
      confirm: "SandiLain123",
    });
    assert.equal(result.success, false);
    if (!result.success) assert.deepEqual(Object.keys(fieldErrors(result.error)), ["confirm"]);
  });

  it("menjaga angka nol terdepan pada kode 2FA dan memerlukan enam digit", () => {
    assert.deepEqual(totpSchema.parse({ code: "012 345" }), { code: "012345" });
    assert.equal(totpSchema.safeParse({ code: "12345" }).success, false);
    assert.equal(totpSchema.safeParse({ code: "12345a" }).success, false);
  });
});
