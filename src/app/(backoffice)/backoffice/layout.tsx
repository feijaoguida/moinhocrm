import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Backoffice SaaS · Moinho CMS",
  robots: {
    index: false,
    follow: false,
  },
};

export default function BackofficeLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-[#F2F3F4] text-[#241F21]">{children}</div>;
}
