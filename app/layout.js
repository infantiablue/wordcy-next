import { AuthProvider } from "@/components/auth-provider";
import Navigation from "@/components/navigation";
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
				url: "/og-image.jpg",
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
		images: ["/twitter-image.jpg"],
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
				<link rel='preload' href='/api/quotes/public?limit=4' as='fetch' crossOrigin='anonymous' />
				<meta name='theme-color' content='#3b82f6' />
				<link rel='icon' href='/icon.svg' type='image/svg+xml' />
				<link rel='icon' type='image/png' sizes='32x32' href='/icon?size=32' />
				<link rel='icon' type='image/png' sizes='16x16' href='/icon?size=16' />
				<link rel='apple-touch-icon' sizes='180x180' href='/icon?size=180&rounded=1' />
				<link rel='mask-icon' href='/icon.svg' color='#3b82f6' />
				<link rel='manifest' href='/manifest.json' />
			</head>
			<body className={`${inter.className} ${inter.variable} font-sans antialiased transition-theme`}>
				<ThemeProvider>
					<AuthProvider>
						<ToastProvider>
							<div className='min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 transition-theme'>
								<div className="absolute inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] dark:[mask-image:linear-gradient(180deg,rgba(255,255,255,0.1),rgba(255,255,255,0))]"></div>
								<div className='relative'>
									<Navigation />
									<main className='relative z-10'>{children}</main>
								</div>
							</div>
						</ToastProvider>
					</AuthProvider>
				</ThemeProvider>
			</body>
		</html>
	);
}
