import type { ReactNode } from "react";
import Poster from "./Poster";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export default function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-dvh grid-rows-[9rem_1fr] sm:grid-rows-[14rem_1fr] lg:grid-cols-2 lg:grid-rows-1">
      <div className="overflow-hidden lg:sticky lg:top-0 lg:h-dvh">
        <Poster />
      </div>
      <main className="flex flex-col px-6 py-8 sm:px-10 lg:py-10">
        <p className="text-sm font-semibold tracking-tight text-[#E9B96C]">Gold Rule</p>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-8">
          <h1 className="text-4xl font-semibold tracking-tight text-balance text-white">{title}</h1>
          <p className="mb-8 mt-3 text-gray-400">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
