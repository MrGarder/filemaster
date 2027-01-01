"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Folder, Headset, User, Users, LogOut } from "lucide-react";
import { FileMasterLogo } from "@/components/brand/Logo";
import { MyFiles } from "@/components/MyFiles";
import { Support } from "@/components/Support";
import { api } from "@/lib/api";

export default function Cabinet() {
  const router = useRouter();
  const [me, setMe] = useState<{ name: string; email: string; admin: boolean }>();
  const [tab, setTab] = useState("Мои файлы");
  const [users, setUsers] = useState<{ name: string; email: string }[]>([]);
  const out = () => { localStorage.removeItem("token"); router.push("/auth"); };
  useEffect(() => {
    api("/me").then(async u => { setMe(u); if (u.admin) setUsers(await api("/users")); }).catch(() => router.push("/auth"));
  }, []);
  if (!me) return <p className="p-10">Загрузка… Первый запуск может занять около минуты.</p>;
  const items = [["Мои файлы", Folder], ["Поддержка", Headset], ["Профиль", User], ...(me.admin ? [["Админ-панель", Users] as const] : [])] as const;
  return (
    <div className="min-h-screen md:flex">
      <aside className="border-white/10 bg-navy p-4 md:min-h-screen md:w-64 md:border-r">
        <FileMasterLogo />
        <nav className="mt-6 flex gap-1 overflow-x-auto md:flex-col">
          {items.map(([t, I]) => <button key={t} onClick={() => setTab(t)} className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-left ${tab === t ? "bg-violet text-white" : "hover:bg-white/5"}`}><I size={18} />{t}</button>)}
          <button onClick={out} className="flex shrink-0 items-center gap-3 px-3 py-2 text-red-300"><LogOut size={18} />Выйти</button>
        </nav>
      </aside>
      <main className="flex-1 p-5 md:p-10">
        <h1 className="mb-6 text-3xl font-bold text-white">{tab}</h1>
        {tab === "Мои файлы" && <MyFiles />}
        <Support admin={me.admin} visible={tab === "Поддержка" || tab === "Админ-панель"} />
        {tab === "Профиль" && <div className="glass p-6"><p className="text-xl">{me.name}</p><p className="text-slate-400">{me.email}</p></div>}
        {tab === "Админ-панель" && <div className="mt-6"><h2 className="mb-3 text-xl">Пользователи: {users.length}</h2>
          {users.map(u => <p key={u.email} className="glass mb-2 p-4">{u.name} · {u.email}</p>)}</div>}
      </main>
    </div>
  );
}
