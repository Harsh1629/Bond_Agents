import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AppProvider } from "./context/AppContext";
const geistSans = Geist({
	variable: "--font-geist-sans",
	subsets: ["latin"],
});

const geistMono = Geist_Mono({
	variable: "--font-geist-mono",
	subsets: ["latin"],
});

export const metadata: Metadata = {
	title: "Tapbonds AI",
	description: "Add and manage tapbonds with ease",
	icons: [
		{
			href: "/favicon.svg",
			url: "/favicon.svg"
		}
	],
	keywords: ["tapbonds", "market", "bonds", "government bonds", "ai agent", "openai", "chatgpt", "gemini"],
	authors: [{ name: "synth surge team" }],
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<AppProvider>
			<html lang="en">
				<body
					className={`${geistSans.variable} ${geistMono.variable} antialiased`}
				>
					<main>{children}</main>
				</body>
			</html>
		</AppProvider>
	);
}
