import { FolderOpen, Send, PieChart, Search, Smartphone, Monitor, ShieldCheck, Headset } from "lucide-react";
import { faq } from "@/lib/content";
const features = [[FolderOpen,"Файлы","Просмотр и порядок в папках телефона с компьютера."],[Send,"Передача","Перенос файлов между своими устройствами."],[PieChart,"Анализ памяти","Видно, что именно занимает место."],[Search,"Большие и ненужные","Поиск кандидатов на удаление."]] as const;
const S = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) =>
  <section id={id} className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16"><h2 className="mb-8 text-3xl font-bold text-white">{title}</h2>{children}</section>;
export function Sections() {
  return (<>
    <S id="features" title="Что умеет FileMaster"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {features.map(([I, t, d]) => <div key={t} className="glass p-6 transition hover:-translate-y-1 hover:border-violet"><I className="mb-4 text-sky" /><h3 className="font-semibold text-white">{t}</h3><p className="mt-2 text-sm text-slate-400">{d}</p></div>)}</div></S>
    <S id="devices" title="Подключение устройств"><ol className="grid list-inside list-decimal gap-4 md:grid-cols-3">
      {["Создайте аккаунт","Установите приложение на телефон","Подтвердите подключение на телефоне"].map(t => <li key={t} className="glass p-6">{t}</li>)}</ol>
      <p className="mt-6 flex gap-3 text-slate-400"><Smartphone /><Monitor />Несколько телефонов и компьютер в одном аккаунте.</p></S>
    <S id="security" title="Безопасность"><div className="glass flex gap-5 p-8"><ShieldCheck className="shrink-0 text-sky" size={36} /><p>Каждая операция требует разрешения владельца. Удаление и другие опасные действия нужно подтвердить ещё раз.</p></div></S>
    <S id="support" title="Техническая поддержка"><div className="glass flex gap-5 p-8"><Headset className="shrink-0 text-violet" size={36} /><p>Специалист помогает с файлами только после того, как вы дали ему доступ. Доступ можно отозвать.</p></div></S>
    <S id="faq" title="Частые вопросы">{faq.map(([q, a]) => <details key={q} className="glass mb-3 p-5"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-3 text-slate-400">{a}</p></details>)}</S>
    <footer className="border-t border-white/10 py-8 text-center text-sm text-slate-500">© 2027 FileMaster</footer>
  </>);
}
