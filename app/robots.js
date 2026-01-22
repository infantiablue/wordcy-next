import { BASE_URL } from "@/lib/constants";

export default function robots() {
	return {
		rules: [
			// Dedicated rule for social media crawlers - allows full site access including /api/og/
			{
				userAgent: ["Twitterbot", "facebookexternalhit", "LinkedInBot", "Pinterestbot"],
				allow: "/",
			},
			// General rules for all other crawlers
			{
				userAgent: "*",
				allow: [
					"/",
					"/explore",
					"/zen",
					"/q/",
					"/u/",
					"/author/",
					"/book/",
					"/authors",
					"/books-browse",
					"/api/og/", // Allow OG image generation
				],
				disallow: [
					"/api/", // Block all other API routes
					"/admin/",
					"/dashboard/",
					"/profile/",
					"/quotes/",
					"/books/", // User's private books page (not /book/ which is public)
					"/auth/",
				],
			},
		],
		sitemap: `${BASE_URL}/sitemap.xml`,
	};
}
