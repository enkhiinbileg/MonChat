import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/layout/sidebar";
import { AppProvider } from "@/components/providers/app-provider";
import { FacebookProvider } from "@/components/providers/facebook-provider";
import { AutomationProvider } from "@/components/providers/automation-context";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { LanguageProvider } from "@/components/providers/language-provider";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "MonChat Clone",
  description: "A clone of MonChat dashboard",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} antialiased flex h-screen overflow-hidden`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AppProvider>
            <FacebookProvider>
              <AutomationProvider>
                <LanguageProvider>
                  <Sidebar />
                  <main className="flex-1 overflow-auto bg-[#F6F7F9] dark:bg-background">
                    {children}
                  </main>
                </LanguageProvider>
              </AutomationProvider>
            </FacebookProvider>
          </AppProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
