"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { api, base, send } from "@/lib/api";

type Item = { id: string; name: string; size: number; device: string };
const device = () => /Android/i.test(navigator.userAgent) ? "Телефон Android" : /iPhone|iPad/i.test(navigator.userAgent) ? "iPhone / iPad" : "Компьютер";

export function MyFiles() {
  const [files, setFiles] = useState<Item[]>([]);
  const [q, setQ] = useState(""), [status, setStatus] = useState("");
  const load = () => api("/files").then(setFiles);
  const fail = (e: Error) => setStatus(e.message);
  useEffect(() => { load().catch(fail); const i = setInterval(() => load().catch(() => {}), 5000); return () => clearInterval(i); }, []);
  async function upload(list: File[]) {
    try {
      for (const [i, f] of list.entries()) {
        setStatus(`Загрузка ${i + 1} из ${list.length}: ${f.name}`);
        const d = new FormData(); d.append("file", f); d.append("device", device());
        await send("/files", d);
      }
      setStatus("Готово");
    } catch (e) { fail(e as Error); }
    load().catch(fail);
  }
  async function download(f: Item) {
    setStatus(`Скачивание: ${f.name}`);
    try {
      const r = await fetch(`${base}/files/${f.id}`, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
      if (!r.ok) throw new Error("Не удалось скачать");
      const a = document.createElement("a"); a.href = URL.createObjectURL(await r.blob()); a.download = f.name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000); setStatus("");
    } catch (e) { fail(e as Error); }
  }
  const remove = (f: Item) => { setStatus(""); api(`/files/${f.id}`, undefined, "DELETE").then(load).catch(fail); };
  return (
    <div className="space-y-3">
      <label className="glass block space-y-2 p-4">Выберите файлы или фото на этом устройстве (до 50 МБ каждый)
        <input type="file" multiple className="block w-full" onChange={e => { upload(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
      </label>
      <p role="status" className="text-sky">{status}</p>
      <p className="text-sm text-slate-400">Занято {(files.reduce((a, f) => a + f.size, 0) / 1048576).toFixed(1)} из 300 МБ</p>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Поиск" className="w-full rounded-xl border border-white/10 bg-navy p-3" />
      {files.filter(f => f.name.toLowerCase().includes(q.toLowerCase())).map(f => <div key={f.id} className="glass flex flex-wrap items-center gap-3 p-4">
        <span className="flex-1 break-all">{f.name}<br /><span className="text-sm text-slate-400">{f.device} · {(f.size / 1048576).toFixed(2)} МБ</span></span>
        <Button onClick={() => download(f)}>Скачать</Button>
        <Button variant="outline" onClick={() => remove(f)}>Удалить</Button>
      </div>)}
      {!files.length && <p>Файлов пока нет.</p>}
    </div>
  );
}
