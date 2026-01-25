import { unstable_cache } from "next/cache";
import { createServiceClient } from "@/lib/supabase/service";
import { shuffleArray } from "@/lib/utils";
import ExploreClient from "@/components/explore/explore-client";
import { BASE_URL } from "@/lib/constants";
import { getTopTopics } from "@/lib/queries/topics";

// Cache trending topics for 1 hour (matches homepage caching strategy)
const getCachedTrendingTopics = unstable_cache(
	async () => {
		const supabase = createServiceClient();
		return getTopTopics(supabase, 10);
	},
	["explore-page-topics"],
	{ revalidate: 3600, tags: ["explore-topics"] }
);

export const metadata = {
	title: "Explore Quotes - Discover Book Wisdom",
	description: "Search and discover inspiring quotes from thousands of books. Find wisdom by author, book title, or topic. Save your favorites to your personal collection.",
	keywords: ["quotes", "book quotes", "inspiring quotes", "wisdom", "literature", "reading"],
	openGraph: {
		title: "Explore Quotes - Discover Book Wisdom",
		description: "Search and discover inspiring quotes from thousands of books. Find wisdom by author, book title, or topic.",
		url: `${BASE_URL}/explore`,
		type: "website",
	},
	twitter: {
		card: "summary_large_image",
		title: "Explore Quotes - Discover Book Wisdom",
		description: "Search and discover inspiring quotes from thousands of books.",
	},
	alternates: {
		canonical: `${BASE_URL}/explore`,
	},
};

// Fetch initial random quotes server-side for SEO
async function getInitialQuotes(limit = 10) {
	try {
		const supabase = createServiceClient();

		// Get total count of crawled quotes
		const { count } = await supabase
			.from("quotes")
			.select("*", { count: "exact", head: true })
			.eq("source", "crawled");

		if (!count || count === 0) {
			return [];
		}

		// Fetch a pool of quotes for diversity
		const poolSize = Math.min(limit * 20, count, 200);
		const maxOffset = Math.max(0, count - poolSize);
		const randomOffset = Math.floor(Math.random() * (maxOffset + 1));

		const { data: pool, error } = await supabase
			.from("quotes")
			.select(`
				id,
				content,
				page_number,
				category,
				source,
				source_url,
				save_count,
				like_count,
				created_at,
				books (
					id,
					title,
					author,
					cover_url,
					thumbnail_url
				)
			`)
			.eq("source", "crawled")
			.range(randomOffset, randomOffset + poolSize - 1);

		if (error) {
			console.error("Error fetching initial quotes:", error);
			return [];
		}

		// Shuffle and deduplicate by book for variety
		const shuffledPool = shuffleArray(pool || []);
		const seenBooks = new Set();
		const diverseQuotes = [];

		for (const quote of shuffledPool) {
			const bookKey = `${quote.books?.title}|${quote.books?.author}`;
			if (!seenBooks.has(bookKey)) {
				seenBooks.add(bookKey);
				diverseQuotes.push(quote);
				if (diverseQuotes.length >= limit) break;
			}
		}

		// Transform to expected format (books object contains all book data)
		return diverseQuotes.map((q) => ({
			id: q.id,
			content: q.content,
			category: q.category,
			page_number: q.page_number,
			save_count: q.save_count,
			like_count: q.like_count,
			created_at: q.created_at,
			books: q.books,
		}));
	} catch (error) {
		console.error("Error in getInitialQuotes:", error);
		return [];
	}
}

// CollectionPage schema for SEO
function getCollectionPageSchema() {
	return {
		"@context": "https://schema.org",
		"@type": "CollectionPage",
		"name": "Explore Quotes",
		"description": "Discover inspiring quotes from thousands of books",
		"url": `${BASE_URL}/explore`,
		"isPartOf": {
			"@type": "WebSite",
			"name": "Wordcy",
			"url": BASE_URL,
		},
	};
}

export default async function ExplorePage() {
	// Fetch initial quotes (fresh) and trending topics (cached) server-side
	const [initialQuotes, trendingTopics] = await Promise.all([
		getInitialQuotes(10),
		getCachedTrendingTopics(),
	]);

	return (
		<div className="min-h-screen">
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{ __html: JSON.stringify(getCollectionPageSchema()) }}
			/>
			<div className="container mx-auto px-4 py-8">
				<div className="max-w-7xl mx-auto">
					<ExploreClient initialQuotes={initialQuotes} trendingTopics={trendingTopics} />
				</div>
			</div>
		</div>
	);
}
