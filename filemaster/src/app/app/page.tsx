"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Home, Smartphone, Folder, Send, PieChart, History, Headset, User, Settings, Users, LogOut } from "lucide-react";
import { FileMasterLogo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { Support } from "@/components/Support";

const menu = [["Главная",Home],["Мои устройства",Smartphone],["Файлы",Folder],["Передача файлов",Send],["Анализ памяти",PieChart],["История",History],["Поддержка",Headset],["Профиль",User],["Настройки",Settings]] as const;
const devices = ["Samsung Galaxy A54","Xiaomi Redmi Note 13","Домашний ПК"];
const start = [{ n: "Отпуск.mp4", s: 2400 },{ n: "Лекция.pdf", s: 12 },{ n: "Фото_архив.zip", s: 860 },{ n: "Старый_установщик.apk", s: 145 }];
type Ticket = { id: number; email: string; text: string; status: string };

export default function Cabinet() {
  const router = useRouter();
  const [me, setMe] = useState<{ name: string; email: string; admin: boolean }>();
  const [tab, setTab] = useState("Главная"), [q, setQ] = useState(""), [big, setBig] = useState(false);
  const [files, setFiles] = useState(start), [ask, setAsk] = useState(""), [log, setLog] = useState<string[]>([]);
  const [allow, setAllow] = useState<Record<string, boolean>>({});
  const [tickets, setTickets] = useState<Ticket[]>([]), [users, setUsers] = useState<{ name: string; email: string }[]>([]);
    const out = () => { localStorage.removeItem("token"); router.push("/auth"); };
  const load = async () => {
    const u = await api("/me"); setMe(u); setTickets(await api("/tickets"));
    if (u.admin) setUsers(await api("/users"));
  };
  useEffect(() => { load().catch(() => router.push("/auth")); }, []);
  if (!me) return <p className="p-10">Загрузка…</p>;
  const add = (t: string) => setLog(l => [`${new Date().toLocaleTimeString("ru")} — ${t}`, ...l]);
  const shown = files.filter(f => f.n.toLowerCase().includes(q.toLowerCase()) && (!big || f.s > 500));
  const total = files.reduce((a, f) => a + f.s, 0);
  const card = "glass mb-3 flex flex-wrap items-center gap-3 p-4";
  const input = "w-full rounded-xl border border-white/10 bg-navy p-3";
  const items = me.admin ? [...menu, ["Админ-панель", Users] as const] : menu;

  return (
    <div className="min-h-screen md:flex">
      <aside className="border-white/10 bg-navy p-4 md:min-h-screen md:w-64 md:border-r">
        <FileMasterLogo />
        <nav className="mt-6 flex gap-1 overflow-x-auto md:flex-col">
          {items.map(([t, I]) => <button key={t} onClick={() => setTab(t)} className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2 text-left transition ${tab === t ? "bg-violet text-white" : "hover:bg-white/5"}`}><I size={18} />{t}</button>)}
          <button onClick={out} className="flex shrink-0 items-center gap-3 px-3 py-2 text-red-300"><LogOut size={18} />Выйти</button>
        </nav>
      </aside>
      <main className="flex-1 p-5 md:p-10">
        <h1 className="mb-2 text-3xl font-bold text-white">{tab}</h1>
        <p className="mb-6 text-sm text-slate-400">Устройства и файлы демонстрационные. Аккаунты и обращения настоящие.</p>
        {tab === "Главная" && <><p className="mb-4 text-xl">Здравствуйте, {me.name}!</p><div className="grid gap-4 sm:grid-cols-3">
          {[["Устройства", devices.length],["Файлы", files.length],["Обращения", tickets.length]].map(([t, n]) => <div key={t} className="glass p-6"><p>{t}</p><p className="text-4xl font-bold text-sky">{n}</p></div>)}</div></>}
        {tab === "Мои устройства" && devices.map(d => <label key={d} className={card}><Smartphone className="text-sky" /><span className="flex-1">{d}</span>Доступ специалисту
          <input type="checkbox" className="h-5 w-5 accent-violet" checked={!!allow[d]} onChange={e => { setAllow({ ...allow, [d]: e.target.checked }); add(`${e.target.checked ? "Выдан" : "Отозван"} доступ: ${d}`); }} /></label>)}
        {tab === "Файлы" && <><input value={q} onChange={e => setQ(e.target.value)} placeholder="Поиск файлов" className={input} />
          <label className="my-3 flex gap-2"><input type="checkbox" checked={big} onChange={e => setBig(e.target.checked)} />Только большие (от 500 МБ)</label>
          {shown.map(f => <div key={f.n} className={card}><Folder className="text-sky" /><span className="flex-1">{f.n}</span>{f.s} МБ
            <Button variant="outline" onClick={() => { if (ask !== f.n) return setAsk(f.n); setFiles(files.filter(x => x !== f)); add(`Удалён демо-файл ${f.n}`); }}>{ask === f.n ? "Подтвердить удаление" : "Удалить"}</Button></div>)}
          {!shown.length && <p>Файлы не найдены. Измените поиск или фильтр.</p>}</>}
        {tab === "Передача файлов" && files.map(f => <div key={f.n} className={card}><span className="flex-1">{f.n}</span><Button onClick={() => { add(`Демо-передача: ${f.n}`); setAsk(`sent:${f.n}`); }}>{ask === `sent:${f.n}` ? "Передано (демо)" : "Передать на ПК"}</Button></div>)}
        {tab === "Анализ памяти" && files.map(f => <div key={f.n} className="mb-4"><div className="flex justify-between"><span>{f.n}</span><span>{f.s} МБ</span></div><div className="h-3 rounded bg-white/10"><div className="h-3 rounded bg-gradient-to-r from-violet to-sky" style={{ width: `${(f.s / total) * 100}%` }} /></div></div>)}
        {tab === "История" && (log.length ? log.map((l, i) => <p key={i} className={card}>{l}</p>) : <p>Действий пока нет.</p>)}
        <Support admin={me.admin} visible={tab === "Поддержка" || (me.admin && tab === "Админ-панель")} />
        {tab === "Профиль" && <div className="glass p-6"><p className="text-xl">{me.name}</p><p className="text-slate-400">{me.email}</p></div>}
        {tab === "Настройки" && <Button variant="outline" onClick={out}>Выйти из аккаунта</Button>}
        {tab === "Админ-панель" && <><h2 className="mb-3 text-xl">Пользователи: {users.length}</h2>
          {users.map(u => <div key={u.email} className={card}><span className="flex-1">{u.name}</span>{u.email}</div>)}</>}
      </main>
    </div>
  );
}
