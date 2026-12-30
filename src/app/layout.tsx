import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Branch — AI Workflow Builder",
  description: "Build and run visual YES/NO AI decision workflows."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
