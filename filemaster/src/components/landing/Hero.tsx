"use client";
import { useState } from "react";
import { Download, Monitor, Smartphone, Folder } from "lucide-react";
import { Button } from "@/components/ui/button";
const demo = {
  phone: { label: "Телефон", used: 72, files: [["Камера","18,4 ГБ"],["Загрузки","6,1 ГБ"],["Видео из чатов","9,7 ГБ"]] },
  pc: { label: "Компьютер", used: 46, files: [["Документы","12,8 ГБ"],["Проекты","34,2 ГБ"],["Архив фото","88 ГБ"]] } };
export function Hero() {
  const [tab, setTab] = useState<keyof typeof demo>("phone");
  const [note, setNote] = useState(false);
  const d = demo[tab];
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 lg:grid-cols-2">
      <div>
        <h1 className="text-5xl font-extrabold leading-tight text-white md:text-6xl">Ваши файлы. Полный контроль</h1>
        <p className="mt-5 max-w-md text-lg text-slate-400">Управляйте файлами телефонов с компьютера, передавайте их между устройствами и освобождайте память.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button onClick={() => setNote(true)}><Download size={18} />Скачать приложение</Button>
          <Button asChild variant="outline"><a href="#features">Подробнее</a></Button>
        </div>
        <p role="status" className="mt-3 text-sm text-sky">{note && "Приложение ещё в разработке. Ссылка появится здесь."}</p>
      </div>
      <div className={`glass mx-auto w-full p-5 shadow-2xl shadow-violet/20 transition-all duration-500 ${tab === "phone" ? "max-w-xs rounded-[2.5rem]" : "max-w-lg"}`}>
        <div className="mb-5 flex gap-2">
          {(["phone","pc"] as const).map(k => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)} className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 ${tab === k ? "bg-violet text-white" : "bg-white/5"}`}>{k === "phone" ? <Smartphone size={16} /> : <Monitor size={16} />}{demo[k].label}</button>)}
        </div>
        <p className="text-sm">Занято {d.used}% (демо)</p>
        <div className="my-2 h-2 rounded bg-white/10"><div className="h-2 rounded bg-gradient-to-r from-violet to-sky transition-all duration-500" style={{ width: `${d.used}%` }} /></div>
        {d.files.map(([n, s]) => <div key={n} className="mt-3 flex items-center gap-3 rounded-xl bg-navy p-3"><Folder className="text-sky" /><span className="flex-1">{n}</span><span className="text-sm text-slate-400">{s}</span></div>)}
      </div>
    </section>
  );
}
