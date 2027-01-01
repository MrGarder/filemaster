import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
const styles = cva("inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky", {
  variants: { variant: {
    default: "bg-gradient-to-r from-violet to-[#3d6bff] text-white shadow-lg shadow-violet/30",
    outline: "border border-white/15 hover:bg-white/10" } },
  defaultVariants: { variant: "default" } });
export function Button({ asChild, variant, className = "", ...p }:
  React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof styles> & { asChild?: boolean }) {
  const C = asChild ? Slot : "button";
  return <C className={`${styles({ variant })} ${className}`} {...p} />;
}
