"use client";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { FileMasterLogo } from "@/components/brand/Logo";
import { nav } from "@/lib/content";
export function Navbar() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-ink/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
        <a href="#"><FileMasterLogo /></a>
        <button className="md:hidden" aria-label="Меню" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        <nav className={`${open ? "flex" : "hidden"} absolute inset-x-0 top-full flex-col gap-4 bg-navy p-5 md:static md:flex md:flex-row md:bg-transparent md:p-0`}>
          {nav.map(([id, t]) => <a key={id} href={`#${id}`} onClick={() => setOpen(false)} className="hover:text-sky">{t}</a>)}
          <a href="/auth" className="font-semibold text-sky">Войти</a>
        </nav>
      </div>
    </header>
  );
}
