import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RELIEFROUTER — Emergency Operations",
  description: "From disaster signals to coordinated action.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Browser extensions can add attributes (e.g. an inline style) to <html>
    // before React hydrates. This only silences mismatches on this element,
    // not on anything inside it.
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
