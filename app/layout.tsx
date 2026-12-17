import "./globals.css";

export const metadata = {
  title: "Social Media",
  description: "Create, design and publish Instagram posts and Meta ads with AI.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
