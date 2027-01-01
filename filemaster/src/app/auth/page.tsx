"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileMasterLogo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
export default function Auth() {
  const [reg, setReg] = useState(false), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const router = useRouter();
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const { token } = await api(reg ? "/register" : "/login", Object.fromEntries(new FormData(e.currentTarget)));
      localStorage.setItem("token", token); router.push("/app");
    } catch (x) { setErr((x as Error).message); setBusy(false); }
  }
  const field = "w-full rounded-xl border border-white/10 bg-ink p-3 outline-none focus:border-violet";
  return (
    <main className="grid min-h-screen place-items-center bg-[radial-gradient(circle_at_top,#2a1766,transparent_60%)] p-5">
      <form onSubmit={submit} className="glass w-full max-w-sm space-y-4 p-8 shadow-2xl shadow-violet/20">
        <a href="/"><FileMasterLogo /></a>
        <h1 className="text-2xl font-bold text-white">{reg ? "Регистрация" : "Вход"}</h1>
        {reg && <input name="name" required minLength={2} placeholder="Имя" className={field} />}
        <input name="email" type="email" required placeholder="Email" className={field} />
        <input name="password" type="password" required minLength={8} placeholder="Пароль (от 8 символов)" className={field} />
        <p role="alert" className="text-sm text-red-400">{err}</p>
        <Button disabled={busy} className="w-full">{reg ? "Создать аккаунт" : "Войти"}</Button>
        <button type="button" onClick={() => setReg(!reg)} className="w-full text-sm text-sky">{reg ? "Уже есть аккаунт? Войти" : "Нет аккаунта? Регистрация"}</button>
      </form>
    </main>
  );
}
