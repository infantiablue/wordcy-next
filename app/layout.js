import { AuthProvider } from "@/components/auth-provider";
import { CookieConsentProvider } from "@/components/cookie-consent";
import { ThemeProvider } from "@/components/theme-provider";
import { ToastProvider } from "@/components/toast-provider";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
	subsets: ["latin"],
	display: "swap",
	variable: "--font-inter",
});

export const metadata = {
	title: {
		default: "Wordcy - Save Your Favorite Book Quotes",
		template: "%s | Wordcy",
	},
	description:
		"Discover, collect, and share your favorite quotes from books. Build your personal library of wisdom and connect with fellow book lovers.",
	keywords: ["quotes", "books", "reading", "literature", "inspiration", "book quotes", "book collection"],
	authors: [{ name: "Wordcy Team" }],
	creator: "Wordcy",
	publisher: "Wordcy",
	formatDetection: {
		email: false,
		address: false,
		telephone: false,
	},
	metadataBase: new URL("https://wordcy.com"),
	alternates: {
		canonical: "/",
	},
	openGraph: {
		type: "website",
		locale: "en_US",
		url: "https://wordcy.com",
		siteName: "Wordcy",
		title: "Wordcy - Save Your Favorite Book Quotes",
		description: "Discover, collect, and share your favorite quotes from books. Build your personal library of wisdom.",
		images: [
			{
				url: "/og-image.png",
				width: 1200,
				height: 630,
				alt: "Wordcy - Save Your Favorite Book Quotes",
			},
		],
	},
	twitter: {
		card: "summary_large_image",
		title: "Wordcy - Save Your Favorite Book Quotes",
		description: "Discover, collect, and share your favorite quotes from books.",
		images: ["/twitter-image.png"],
	},
	robots: {
		index: true,
		follow: true,
		googleBot: {
			index: true,
			follow: true,
			"max-video-preview": -1,
			"max-image-preview": "large",
			"max-snippet": -1,
		},
	},
	verification: {
		google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "",
	},
};

export default function RootLayout({ children }) {
	return (
		<html lang='en' suppressHydrationWarning data-scroll-behavior='smooth'>
			<head>
				<link rel='preconnect' href='https://fonts.googleapis.com' />
				<link rel='preconnect' href='https://fonts.gstatic.com' crossOrigin='anonymous' />
				<link rel='dns-prefetch' href='https://zmzktpseroqnyogliobw.supabase.co' />
				<link rel='dns-prefetch' href='https://books.googleapis.com' />
				<meta name='theme-color' content='#f59e0b' />
				<link rel='icon' href='/icons/favicon-32x32.png' type='image/png' sizes='32x32' />
				<link rel='icon' href='/icons/favicon-16x16.png' type='image/png' sizes='16x16' />
				<link rel='apple-touch-icon' href='/icons/apple-touch-icon.png' sizes='180x180' />
				<link rel='manifest' href='/manifest.json' />
			</head>
			<body className={`${inter.className} ${inter.variable} font-sans antialiased transition-theme`}>
				<script
					type="application/ld+json"
					dangerouslySetInnerHTML={{
						__html: JSON.stringify({
							"@context": "https://schema.org",
							"@type": "Organization",
							"name": "Wordcy",
							"url": "https://wordcy.com",
							"logo": "https://wordcy.com/logo.webp",
							"description": "Save, organize, and rediscover your favorite book quotes.",
							"sameAs": ["https://twitter.com/wordcyapp"]
						})
					}}
				/>
				<ThemeProvider>
					<AuthProvider>
						<ToastProvider>
							<CookieConsentProvider>{children}</CookieConsentProvider>
						</ToastProvider>
					</AuthProvider>
				</ThemeProvider>
			</body>
		</html>
	);
}
