"use client";

import { useAuth } from "@/components/auth-provider";
import { OptimizedMasonry } from "@/components/optimized-masonry";
import { useEffect, useState, useRef, useCallback } from "react";

export default function ExplorePage() {
	const { user, supabase } = useAuth();
	// Random quotes section
	const [randomQuotes, setRandomQuotes] = useState([]);
	const [randomLoading, setRandomLoading] = useState(true);
	// All quotes section
	const [quotes, setQuotes] = useState([]);
	const [loading, setLoading] = useState(true);
	const [searchQuery, setSearchQuery] = useState("");
	const [page, setPage] = useState(1);
	const [totalPages, setTotalPages] = useState(1);
	const [authorSearch, setAuthorSearch] = useState("");
	const [bookSearch, setBookSearch] = useState("");
	const searchTimeoutRef = useRef(null);
	// Track user's liked quotes
	const [userLikedQuoteIds, setUserLikedQuoteIds] = useState(new Set());

	/**
	 * Fetch user's liked quote IDs to show liked state
	 */
	const fetchUserLikes = useCallback(async () => {
		if (!user || !supabase) return;

		try {
			const { data: likes } = await supabase
				.from('user_likes')
				.select('quote_id')
				.eq('user_id', user.id);

			if (likes) {
				setUserLikedQuoteIds(new Set(likes.map(l => l.quote_id)));
			}
		} catch (error) {
			console.error('Error fetching user likes:', error);
		}
	}, [user, supabase]);

	// Fetch user's likes when user changes
	useEffect(() => {
		fetchUserLikes();
	}, [fetchUserLikes]);

	useEffect(() => {
		loadRandomQuotes();
	}, []);

	useEffect(() => {
		// Debounce search using ref to avoid stale closure
		if (searchTimeoutRef.current) {
			clearTimeout(searchTimeoutRef.current);
		}

		searchTimeoutRef.current = setTimeout(
			() => {
				setPage(1);
				loadQuotes();
			},
			searchQuery || authorSearch || bookSearch ? 500 : 0
		);

		return () => {
			if (searchTimeoutRef.current) {
				clearTimeout(searchTimeoutRef.current);
			}
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [searchQuery, authorSearch, bookSearch]);

	useEffect(() => {
		loadQuotes();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [page]);

	const loadRandomQuotes = async () => {
		setRandomLoading(true);
		try {
			const params = new URLSearchParams({
				limit: "5",
				random: "true",
			});
			const response = await fetch(`/api/crawled-quotes?${params}`);
			const data = await response.json();
			if (response.ok) {
				setRandomQuotes(data.quotes || []);
			}
		} catch (error) {
			console.error("Error loading random quotes:", error);
		} finally {
			setRandomLoading(false);
		}
	};

	const loadQuotes = async () => {
		setLoading(true);
		try {
			const params = new URLSearchParams({
				page: page.toString(),
				limit: "12",
			});

			if (authorSearch.trim()) {
				params.append("author_search", authorSearch.trim());
			}

			if (bookSearch.trim()) {
				params.append("book_search", bookSearch.trim());
			}

			if (searchQuery.trim()) {
				params.append("search", searchQuery.trim());
			}

			const response = await fetch(`/api/crawled-quotes?${params}`);
			const data = await response.json();

			if (response.ok) {
				setQuotes(data.quotes || []);
				setTotalPages(data.totalPages || 1);
			} else {
				console.error("Error loading quotes:", data.error);
				setQuotes([]);
			}
		} catch (error) {
			console.error("Error loading quotes:", error);
			setQuotes([]);
		} finally {
			setLoading(false);
		}
	};

	const clearFilters = () => {
		setSearchQuery("");
		setAuthorSearch("");
		setBookSearch("");
		setPage(1);
	};

	return (
		<div className='min-h-screen bg-gray-50 dark:bg-gray-900'>
			<div className='container mx-auto px-4 py-8'>
				<div className='max-w-7xl mx-auto'>
					{/* Header */}
					<div className='mb-8'>
						<h1 className='text-3xl font-bold text-gray-900 dark:text-white mb-4'>Explore Quotes</h1>
						<p className='text-gray-600 dark:text-gray-400'>
							Discover inspiring quotes from the most read books and save them to your personal collection
						</p>
					</div>

					{/* Random Picks Section */}
					<div className='mb-12'>
						<div className='flex items-center justify-between mb-6'>
							<h2 className='text-2xl font-bold text-gray-900 dark:text-white'>Random Picks</h2>
							<button
								onClick={loadRandomQuotes}
								disabled={randomLoading}
								className='text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 text-sm flex items-center gap-1 disabled:opacity-50'
							>
								<svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
									<path
										strokeLinecap='round'
										strokeLinejoin='round'
										strokeWidth={2}
										d='M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15'
									/>
								</svg>
								{randomLoading ? "Loading..." : "Shuffle"}
							</button>
						</div>

						{/* Same card style as All Quotes section */}
						<OptimizedMasonry
							quotes={randomQuotes}
							loading={randomLoading}
							getQuoteFontSizeClass={() => "text-lg"}
							isPublicView={true}
							userLikedQuoteIds={userLikedQuoteIds}
						/>
					</div>

					{/* All Quotes Section Header */}
					<div className='mb-6'>
						<h2 className='text-2xl font-bold text-gray-900 dark:text-white'>All Quotes</h2>
						<p className='text-sm text-gray-600 dark:text-gray-400'>Sorted by newest first</p>
					</div>

					{/* Filters */}
					<div className='bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-8'>
						<div className='grid grid-cols-1 md:grid-cols-3 gap-4 mb-4'>
							{/* Search */}
							<div>
								<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>Search Quotes</label>
								<input
									type='text'
									placeholder='Search quotes...'
									value={searchQuery}
									onChange={(e) => setSearchQuery(e.target.value)}
									className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
								/>
							</div>

							{/* Book Search */}
							<div>
								<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>Book Title</label>
								<input
									type='text'
									placeholder='Search by book title...'
									value={bookSearch}
									onChange={(e) => setBookSearch(e.target.value)}
									className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
								/>
							</div>

							{/* Author Search */}
							<div>
								<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>Author</label>
								<input
									type='text'
									placeholder='Search by author...'
									value={authorSearch}
									onChange={(e) => setAuthorSearch(e.target.value)}
									className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
								/>
							</div>
						</div>

						{/* Filter Actions */}
						<div className='flex justify-between items-center'>
							<div className='text-sm text-gray-600 dark:text-gray-400'>
								{loading ? "Loading..." : `${quotes.length} quotes found`}
							</div>

							{(searchQuery || authorSearch || bookSearch) && (
								<button
									onClick={clearFilters}
									className='px-4 py-2 text-sm bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors'
								>
									Clear Filters
								</button>
							)}
						</div>
					</div>

					{/* Optimized Masonry Grid with LCP optimization for explore quotes */}
					<OptimizedMasonry
						quotes={quotes}
						loading={loading}
						getQuoteFontSizeClass={() => "text-lg"}
						isPublicView={true}
						userLikedQuoteIds={userLikedQuoteIds}
					/>

					{/* Pagination */}
					{!loading && quotes.length > 0 && totalPages > 1 && (
						<div className='flex justify-center items-center space-x-4 mt-8'>
							<button
								onClick={() => setPage(Math.max(1, page - 1))}
								disabled={page === 1}
								className='px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors'
							>
								Previous
							</button>

							<span className='text-gray-600 dark:text-gray-400'>
								Page {page} of {totalPages}
							</span>

							<button
								onClick={() => setPage(Math.min(totalPages, page + 1))}
								disabled={page === totalPages}
								className='px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors'
							>
								Next
							</button>
						</div>
					)}

					{/* Empty State */}
					{!loading && quotes.length === 0 && (
						<div className='text-center py-12'>
							<svg className='w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
								<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z' />
							</svg>
							<h3 className='text-lg font-semibold text-gray-900 dark:text-white mb-2'>No quotes found</h3>
							<p className='text-gray-600 dark:text-gray-400 mb-4'>
								{searchQuery || authorSearch || bookSearch
									? "Try adjusting your search filters or search terms."
									: "No quotes have been crawled yet. Check back later or contact the admin."}
							</p>
							{(searchQuery || authorSearch || bookSearch) && (
								<button onClick={clearFilters} className='px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors'>
									Clear Filters
								</button>
							)}
						</div>
					)}
				</div>
			</div>
		</div>
	);
}
