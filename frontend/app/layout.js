import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { AlertProvider } from "@/components/AlertProvider";
import SessionTimeout from "@/components/SessionTimeout";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Haiti Mission System",
  description: "Resource and personnel management system",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-black text-slate-200`}
      >
        <AlertProvider>
          <SessionTimeout>
            <Sidebar>{children}</Sidebar>
          </SessionTimeout>
        </AlertProvider>
      </body>
    </html>
  );
}
