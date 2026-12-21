import type { ReactNode } from "react";

interface DashboardLayoutProps {
  title: ReactNode;
  nav: ReactNode;
  children: ReactNode;
}

// Small screens scroll as one page, with room for the bar at the bottom. From 1280px up, everything
// fits the window and only the lists inside the cards scroll.
export default function DashboardLayout({ title, nav, children }: DashboardLayoutProps) {
  return (
    <div className="mx-auto grid max-w-[110rem] content-start gap-5 p-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:px-8 sm:pt-6 xl:h-dvh xl:grid-rows-[auto_minmax(0,1fr)] xl:content-stretch xl:gap-6 xl:px-8 xl:py-6">
      <header className="xl:flex xl:items-center xl:justify-between">
        {title}
        {nav}
      </header>
      <main className="min-w-0 xl:min-h-0">{children}</main>
    </div>
  );
}
