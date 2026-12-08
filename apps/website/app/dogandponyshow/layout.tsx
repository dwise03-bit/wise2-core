import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./dogandponyshow.css";
import { SiteHeader } from "./_components/SiteHeader";
import { SiteFooter } from "./_components/SiteFooter";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-playfair",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Uncle Tony’s Freeze Dry WISE™ | Hometown Foods, Done With Respect",
  description:
    "Family-rooted specialty food brand inspired by Uncle Tony’s Texas-to-New-York shrimp egg roll tradition. Request hometown dishes, explore preservation trials, and track verified milestones.",
};

export default function DogAndPonyShowLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`dps-shell ${playfair.variable} ${jakarta.variable} min-h-screen flex flex-col antialiased`}>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
