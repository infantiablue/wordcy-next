import { Footer } from "@/components/footer";
import Navigation from "@/components/navigation";
import { ShareSettingsProvider } from "@/components/share-settings-provider";
import { SparklingStars } from "@/components/sparkling-stars";

export default function MainLayout({ children }) {
	return (
		<ShareSettingsProvider>
			<div className='min-h-screen flex flex-col bg-gradient-to-br from-gray-50 via-amber-50/30 to-orange-50/20 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 transition-theme'>
				<div className="absolute inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] dark:[mask-image:linear-gradient(180deg,rgba(255,255,255,0.4),rgba(255,255,255,0))]"></div>
				<SparklingStars />
				<div className='relative flex-1 flex flex-col'>
					<Navigation />
					<main className='relative z-10 flex-1'>{children}</main>
					<Footer />
				</div>
			</div>
		</ShareSettingsProvider>
	);
}
