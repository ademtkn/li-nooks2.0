"use client";

import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { safeNextPath } from "@/lib/safe-next";
import { writeSessionCookie } from "@/lib/session";
import { checkCredentials, checkOtp, mockCredentials } from "@/mocks/auth";
import { ThemeToggle } from "@linooks/ui/components";
import { type FormEvent, useState } from "react";

export function LoginForm({ nextPath }: { nextPath?: string }) {
  const [phase, setPhase] = useState<"credentials" | "otp">("credentials");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const mocksOn = process.env.NEXT_PUBLIC_USE_MOCKS !== "false";

  function onCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = checkCredentials({ username, password });
    setPassword("");
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setError(null);
    setPhase("otp");
  }

  function onOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = checkOtp(otp);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    writeSessionCookie();
    window.location.assign(safeNextPath(nextPath));
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden flex-col justify-between bg-brand-dark-deep p-10 text-brand-on-dark lg:flex">
        <div className="flex items-center gap-3">
          <BrandMark />
          <div>
            <p className="text-lg font-semibold">Li-Nooks</p>
            <p className="text-sm text-white/60">admin.li-nooks.kg</p>
          </div>
        </div>
        <div className="max-w-sm space-y-3">
          <h1 className="text-4xl font-semibold tracking-[-0.04em] leading-tight">
            Her kitabın arkasında iyi bir ekip var.
          </h1>
          <p className="text-sm leading-6 text-white/70">
            İçeriği hazırlayın, sayfaları düzenleyin ve kurumlarınızı tek bir sakin çalışma
            alanından yönetin.
          </p>
        </div>
        <p className="text-xs text-white/70">
          Demo yönetim alanı · Gerçek hesap girişi henüz bağlı değil
        </p>
      </section>
      <section className="relative flex items-center justify-center px-4 py-20 sm:px-8">
        <div className="absolute right-6 top-6">
          <ThemeToggle lightLabel="Açık görünüme geç" darkLabel="Koyu görünüme geç" />
        </div>
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="mb-2 flex items-center gap-2 lg:hidden">
              <BrandMark className="h-7 w-7" />
              <span className="text-sm font-semibold">Li-Nooks Admin</span>
            </div>
            <CardTitle className="text-2xl tracking-tight">
              {phase === "credentials" ? "Hoş geldiniz" : "Doğrulama kodu"}
            </CardTitle>
            <p className="text-sm text-slate-500">
              {phase === "credentials"
                ? "Yönetici hesabı ile devam edin."
                : "İkinci adım mock kodu ister. Sözleşmeye OTP alanı eklenince burası ona bağlanır."}
            </p>
          </CardHeader>
          <CardContent>
            {phase === "credentials" ? (
              <form method="post" className="space-y-4" onSubmit={onCredentials} noValidate>
                <div className="space-y-1.5">
                  <Label htmlFor="username">Kullanıcı adı</Label>
                  <Input
                    id="username"
                    name="username"
                    autoComplete="username"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password">Parola</Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                </div>
                {error ? (
                  <p role="alert" className="text-sm text-brand-danger">
                    {error}
                  </p>
                ) : null}
                <Button type="submit" className="w-full">
                  Devam
                </Button>
              </form>
            ) : (
              <form method="post" className="space-y-4" onSubmit={onOtp} noValidate>
                <div className="space-y-1.5">
                  <Label htmlFor="otp">6 haneli kod</Label>
                  <Input
                    id="otp"
                    name="otp"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={otp}
                    onChange={(event) => setOtp(event.target.value)}
                  />
                </div>
                {error ? (
                  <p role="alert" className="text-sm text-brand-danger">
                    {error}
                  </p>
                ) : null}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setPhase("credentials");
                      setError(null);
                    }}
                  >
                    Geri
                  </Button>
                  <Button type="submit" className="flex-1">
                    Panele gir
                  </Button>
                </div>
              </form>
            )}
            {mocksOn ? (
              <p className="mt-4 text-xs leading-5 text-slate-500">
                Mock: {mockCredentials.username} / {mockCredentials.password} · kod{" "}
                {mockCredentials.otp}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
