import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Smart Task Tracker",
  description: "Barebones task tracker with fake AI intake",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
