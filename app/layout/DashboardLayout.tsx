import React from "react";

interface DashboardLayoutProps {
  header: React.ReactNode;
  sidebar: React.ReactNode;
  children: React.ReactNode;
}

// Small screens stack header, summary and cards and scroll as one page. From 1280px up, everything
// fits the window and only the lists inside the cards scroll.
export default function DashboardLayout({ header, sidebar, children }: DashboardLayoutProps) {
  return (
    <div className="grid min-h-dvh content-start gap-4 p-4 sm:p-6 xl:h-dvh xl:grid-cols-[minmax(0,1fr)_18rem] xl:grid-rows-[auto_minmax(0,1fr)] xl:content-stretch xl:gap-0 xl:p-0">
      <div className="xl:px-6 xl:py-5">{header}</div>
      <aside className="secondary-background rounded-lg p-4 xl:row-span-2 xl:overflow-y-auto xl:rounded-none">
        {sidebar}
      </aside>
      <main className="min-w-0 xl:min-h-0 xl:px-6 xl:pb-6">{children}</main>
    </div>
  );
}
