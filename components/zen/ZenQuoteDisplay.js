'use client';

// Shared container positioning class (DRY)
const containerClass = "absolute bottom-8 left-4 right-4 md:left-12 md:right-auto md:max-w-[45vw] lg:max-w-[40vw]";
const cardClass = "p-6 md:p-8 bg-black/30 backdrop-blur-sm rounded-lg";

export default function ZenQuoteDisplay({ quote, isLoading }) {
	// Only show skeleton on initial load when there's no quote yet
	if (isLoading && !quote) {
		return null; // Hide completely during initial load for cleaner UX
	}

	// No quote available (after loading)
	if (!quote) {
		return (
			<div className={containerClass}>
				<div className={cardClass}>
					<p className="text-lg md:text-xl text-white/80 italic">
						No quotes available. Start exploring and saving quotes!
					</p>
				</div>
			</div>
		);
	}

	// Show quote - keep visible during loading transitions (don't show skeleton)
	return (
		<div className={containerClass}>
			<blockquote className={`${cardClass} transition-all duration-500`}>
				<p className="text-lg md:text-xl lg:text-2xl font-serif italic text-white leading-relaxed mb-6">
					&ldquo;{quote.content}&rdquo;
				</p>
				<footer className="text-white/80">
					<span className="font-medium text-white">— {quote.author}</span>
					{quote.book_title && (
						<span className="text-white/60 block md:inline md:ml-2">
							<span className="hidden md:inline">·</span>
							<span className="md:ml-2 italic">{quote.book_title}</span>
						</span>
					)}
				</footer>
			</blockquote>
		</div>
	);
}
