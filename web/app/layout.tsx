import type { Metadata, Viewport } from "next";
import "./cursor-flow.css";
import "./responsive-polish.css";

export const metadata: Metadata = {
	title: "NXGENVARSITY × PRERANA",
	description: "Learn, explore and excel in the world of technology.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
