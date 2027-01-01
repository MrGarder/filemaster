"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { api, base, send } from "@/lib/api";

type File_ = { id: string; name: string; size: number };
type Ticket = { id: string; email: string; status: string; access: string; until: number; files: File_[]; log: { who: string; text: string; at: number }[] };
const input = "w-full rounded-xl border border-white/10 bg-navy p-3";

export function Support({ admin, visible }: { admin: boolean; visible: boolean }) {
  const [list, setList] = useState<Ticket[]>([]);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  const load = () => api("/tickets").then(setList);
  useEffect(() => { load().catch(() => {}); const i = setInterval(() => load().catch(() => {}), 4000); return () => clearInterval(i); }, []);
  const run = (p: Promise<unknown>) => { setErr(""); return p.catch(e => setErr(e.message)).then(load); };
  const post = (id: string, action: string, body: object = {}) => run(api(`/tickets/${id}/${action}`, body));
  const upload = async (id: string, files: FileList) => {
    for (const f of Array.from(files)) { const d = new FormData(); d.append("file", f); await run(send(`/tickets/${id}/files`, d)); }
  };
  const download = (id: string, f: File_) => run(fetch(`${base}/tickets/${id}/files/${f.id}`, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } })
    .then(async r => { if (!r.ok) throw new Error("Доступ закрыт"); const a = document.createElement("a"); a.href = URL.createObjectURL(await r.blob()); a.download = f.name; a.click(); URL.revokeObjectURL(a.href); }));
  const ask = admin ? undefined : list.find(t => t.access === "requested");
  const say = (key: string, fn: (text: string) => Promise<unknown>) => (
    <div className="flex gap-2">
      <input className={input} placeholder={key === "new" ? "Опишите проблему" : "Сообщение"} value={draft[key] ?? ""} onChange={e => setDraft({ ...draft, [key]: e.target.value })} />
      <Button onClick={() => { const v = draft[key]?.trim(); if (v) run(fn(v).then(() => setDraft(d => ({ ...d, [key]: "" })))); }}>Отправить</Button>
    </div>
  );
  return (
    <>
      {ask && <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-5">
        <div className="glass max-w-md space-y-4 p-6">
          <h2 className="text-xl font-bold text-white">Поддержка просит доступ к файлам</h2>
          <p>Специалист увидит только те файлы и фото, которые вы выберете сами. Доступ закроется через 30 минут, или раньше по вашей кнопке.</p>
          <p className="text-sm text-amber-300">Не отправляйте пароли, коды из СМС, фото банковских карт и документов.</p>
          <div className="flex gap-3">
            <Button onClick={() => post(ask.id, "consent", { allow: true })}>Да, разрешаю</Button>
            <Button variant="outline" onClick={() => post(ask.id, "consent", { allow: false })}>Нет</Button>
          </div>
        </div>
      </div>}
      {visible && <div className="space-y-4">
        <p role="alert" className="text-red-400">{err}</p>
        {!admin && say("new", text => api("/tickets", { text }))}
        {list.map(t => <div key={t.id} className="glass space-y-3 p-4">
          <p className="text-sky">{t.email} · {t.status}</p>
          {t.log.map((m, i) => <p key={i} className="text-sm"><b>{m.who}:</b> {m.text} <span className="text-slate-500">{new Date(m.at * 1000).toLocaleString("ru")}</span></p>)}
          {t.access === "granted" && <div className="space-y-2 rounded-xl border border-violet p-3">
            <p>Доступ открыт до {new Date(t.until * 1000).toLocaleTimeString("ru")}</p>
            {!admin && <input type="file" multiple onChange={e => { if (e.target.files) upload(t.id, e.target.files); e.target.value = ""; }} />}
            {t.files.map(f => <button key={f.id} className="block text-sky underline" onClick={() => download(t.id, f)}>{f.name} ({Math.ceil(f.size / 1024)} КБ)</button>)}
            <Button variant="outline" onClick={() => post(t.id, "stop")}>Завершить доступ</Button>
          </div>}
          {t.status !== "Решено" && <>
            {say(t.id, text => api(`/tickets/${t.id}/message`, { text }))}
            {admin && <div className="flex flex-wrap gap-2">
              {t.access === "none" && <Button variant="outline" onClick={() => post(t.id, "request")}>Запросить доступ</Button>}
              <Button onClick={() => post(t.id, "close")}>Решено</Button>
            </div>}
          </>}
        </div>)}
      </div>}
    </>
  );
}
