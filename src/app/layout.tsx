import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { cookies } from "next/headers";
import { InstantSuspenseProvider } from "@instantdb/react/nextjs";
import schema from "@/instant.schema";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Create Instant App",
  description: "Instant DB Starter App",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const instantRefreshToken = cookieStore.get("instant_refresh_token");

  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <InstantSuspenseProvider
          token={instantRefreshToken?.value}
          config={{
            appId: process.env.NEXT_PUBLIC_INSTANT_APP_ID!,
            schema: JSON.stringify(schema),
            useDateObjects: true,
          }}
        >
          {children}
        </InstantSuspenseProvider>
      </body>
    </html>
  );
}
