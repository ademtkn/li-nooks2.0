import { AuthUser, LoginRequest, type LoginResponse } from "@linooks/contracts";

/** Local mock only. Real admin auth arrives with the API. */
export const mockCredentials = {
  username: "admin",
  password: "linooks-admin",
  otp: "246810",
} as const;

export const mockAdmin = AuthUser.parse({
  id: "8d2a6f3e-1c4b-4e5a-9f70-2b6c0a1d4e11",
  role: "admin",
  name: "Demo Admin",
  email: "admin@li-nooks.kg",
  locale: "ky",
  schoolId: null,
});

export const mockLoginResponse: LoginResponse = {
  accessToken: "mock-access-token",
  refreshToken: "mock-refresh-token",
  user: mockAdmin,
};

export function checkCredentials(input: unknown): { ok: true } | { ok: false; message: string } {
  const parsed = LoginRequest.safeParse(input);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    if (field === "password") return { ok: false, message: "Parola en az 8 karakter olmalı." };
    if (field === "username") return { ok: false, message: "Kullanıcı adı 2–64 karakter olmalı." };
    return { ok: false, message: "Giriş bilgisi geçersiz." };
  }
  if (
    parsed.data.username !== mockCredentials.username ||
    parsed.data.password !== mockCredentials.password
  ) {
    return { ok: false, message: "Kullanıcı adı veya parola hatalı." };
  }
  return { ok: true };
}

export function checkOtp(
  otp: string,
): { ok: true; session: LoginResponse } | { ok: false; message: string } {
  if (otp.trim() !== mockCredentials.otp) {
    return { ok: false, message: "Doğrulama kodu hatalı." };
  }
  return { ok: true, session: mockLoginResponse };
}
