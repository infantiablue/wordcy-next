"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { useClickOutside } from "@/hooks/useClickOutside";
import { useFetchUserLikes } from "@/hooks/useFetchUserLikes";
import { OptimizedMasonry } from "@/components/optimized-masonry";
import { devError } from "@/lib/utils";
import { useEffect, useState, useRef, useCallback } from "react";

// Cooldown durations (in seconds) to prevent API flooding
const SHUFFLE_COOLDOWN_SUCCESS = 15;
const SHUFFLE_COOLDOWN_ERROR = 5;

export default function ExplorePage() {
	const { user, supabase } = useAuth();

	// Tab state
	const [activeTab, setActiveTab] = useState("random");

	// User settings
	const [exploreQuotesCount, setExploreQuotesCount] = useState(10);
	const [showSettings, setShowSettings] = useState(false);
	const settingsRef = useRef(null);

	// Random quotes section
	const [randomQuotes, setRandomQuotes] = useState([]);
	const [randomLoading, setRandomLoading] = useState(true);
	const [shuffleCooldown, setShuffleCooldown] = useState(0);

	// Search section
	const [searchResults, setSearchResults] = useState([]);
	const [searchLoading, setSearchLoading] = useState(false);
	const [hasSearched, setHasSearched] = useState(false);
	const [searchQuery, setSearchQuery] = useState("");
	const [authorSearch, setAuthorSearch] = useState("");
	const [bookSearch, setBookSearch] = useState("");
	const [page, setPage] = useState(1);
	const [totalPages, setTotalPages] = useState(1);
	const [totalCount, setTotalCount] = useState(0);
	const searchTimeoutRef = useRef(null);

	// Track user's liked quotes using shared hook
	const { userLikedQuoteIds } = useFetchUserLikes(user, supabase);

	// Close settings dropdown when clicking outside using shared hook
	const closeSettings = useCallback(() => setShowSettings(false), []);
	useClickOutside(settingsRef, closeSettings, showSettings);

	// Load explore quotes count from localStorage on mount
	useEffect(() => {
		const savedCount = localStorage.getItem("exploreQuotesCount");
		if (savedCount) {
			const count = parseInt(savedCount);
			if (count === 10 || count === 20) {
				setExploreQuotesCount(count);
			}
		}
	}, []);

	// Fetch user's explore_quotes_count setting from profile (overrides localStorage)
	useEffect(() => {
		const fetchUserSettings = async () => {
			if (!user || !supabase) return;

			try {
				const { data } = await supabase
					.from("profiles")
					.select("explore_quotes_count")
					.eq("id", user.id)
					.single();

				if (data?.explore_quotes_count) {
					setExploreQuotesCount(data.explore_quotes_count);
					// Sync localStorage with profile setting
					localStorage.setItem("exploreQuotesCount", data.explore_quotes_count.toString());
				}
			} catch (error) {
				devError("Error fetching user settings:", error);
			}
		};

		fetchUserSettings();
	}, [user, supabase]);

	// Load random quotes on mount and when count changes
	useEffect(() => {
		loadRandomQuotes();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [exploreQuotesCount]);

	// Countdown timer for shuffle cooldown
	useEffect(() => {
		if (shuffleCooldown > 0) {
			const timer = setTimeout(() => setShuffleCooldown(shuffleCooldown - 1), 1000);
			return () => clearTimeout(timer);
		}
	}, [shuffleCooldown]);

	// Handle search with debounce
	useEffect(() => {
		if (activeTab !== "search") return;

		// Only search if there's input
		const hasInput = searchQuery.trim() || authorSearch.trim() || bookSearch.trim();

		if (!hasInput) {
			setHasSearched(false);
			setSearchResults([]);
			return;
		}

		if (searchTimeoutRef.current) {
			clearTimeout(searchTimeoutRef.current);
		}

		searchTimeoutRef.current = setTimeout(() => {
			setPage(1);
			loadSearchResults();
		}, 500);

		return () => {
			if (searchTimeoutRef.current) {
				clearTimeout(searchTimeoutRef.current);
			}
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [searchQuery, authorSearch, bookSearch, activeTab]);

	// Load more results when page changes
	useEffect(() => {
		if (activeTab === "search" && hasSearched && page > 1) {
			loadSearchResults();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [page]);

	const loadRandomQuotes = async () => {
		setRandomLoading(true);
		try {
			const params = new URLSearchParams({
				limit: exploreQuotesCount.toString(),
				random: "true",
				t: Date.now().toString(),
			});
			const response = await fetch(`/api/crawled-quotes?${params}`);
			const data = await response.json();
			if (response.ok) {
				setRandomQuotes(data.quotes || []);
				setShuffleCooldown(SHUFFLE_COOLDOWN_SUCCESS);
			}
		} catch (error) {
			devError("Error loading random quotes:", error);
			setShuffleCooldown(SHUFFLE_COOLDOWN_ERROR);
		} finally {
			setRandomLoading(false);
		}
	};

	const loadSearchResults = async () => {
		setSearchLoading(true);
		setHasSearched(true);
		try {
			const params = new URLSearchParams({
				page: page.toString(),
				limit: exploreQuotesCount.toString(),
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
				setSearchResults(data.quotes || []);
				setTotalPages(data.totalPages || 1);
				setTotalCount(data.totalCount || 0);
			} else {
				devError("Error loading quotes:", data.error);
				setSearchResults([]);
				setTotalCount(0);
			}
		} catch (error) {
			devError("Error loading quotes:", error);
			setSearchResults([]);
			setTotalCount(0);
		} finally {
			setSearchLoading(false);
		}
	};

	const clearFilters = () => {
		setSearchQuery("");
		setAuthorSearch("");
		setBookSearch("");
		setPage(1);
		setHasSearched(false);
		setSearchResults([]);
	};

	const updateQuotesCount = async (newCount) => {
		setExploreQuotesCount(newCount);
		setShowSettings(false);

		// Always save to localStorage
		localStorage.setItem("exploreQuotesCount", newCount.toString());

		// Also save to profile if logged in
		if (user && supabase) {
			try {
				await supabase
					.from("profiles")
					.update({ explore_quotes_count: newCount })
					.eq("id", user.id);
			} catch (error) {
				devError("Error saving setting:", error);
			}
		}
	};

	return (
		<div className="min-h-screen bg-gray-50 dark:bg-gray-900">
			<div className="container mx-auto px-4 py-8">
				<div className="max-w-7xl mx-auto">
					{/* Browse Links */}
					<div className="flex flex-wrap gap-3 mb-6">
						<Link
							href="/authors"
							className="inline-flex items-center px-4 py-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-amber-300 dark:hover:border-amber-700 hover:shadow-sm transition-all text-sm font-medium text-gray-700 dark:text-gray-300"
						>
							<svg className="w-4 h-4 mr-2 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
							</svg>
							Browse Authors
						</Link>
						<Link
							href="/books-browse"
							className="inline-flex items-center px-4 py-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-amber-300 dark:hover:border-amber-700 hover:shadow-sm transition-all text-sm font-medium text-gray-700 dark:text-gray-300"
						>
							<svg className="w-4 h-4 mr-2 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
							</svg>
							Browse Books
						</Link>
						<Link
							href="/zen"
							className="inline-flex items-center px-4 py-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-amber-300 dark:hover:border-amber-700 hover:shadow-sm transition-all text-sm font-medium text-gray-700 dark:text-gray-300"
						>
							<svg className="w-4 h-4 mr-2 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
							</svg>
							Zen Mode
						</Link>
					</div>

					{/* Header with Settings */}
					<div className="mb-6">
						<div className="flex items-center justify-between mb-2">
							<h1 className="text-3xl font-bold text-gray-900 dark:text-white">Explore Quotes</h1>

							{/* Settings Dropdown */}
							<div className="relative" ref={settingsRef}>
								<button
									onClick={() => setShowSettings(!showSettings)}
									className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
									title="Settings"
								>
									<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
									</svg>
								</button>

								{showSettings && (
									<div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-10">
										<div className="p-3">
											<p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
												Random quotes to show
											</p>
											<div className="flex gap-2">
												<button
													onClick={() => updateQuotesCount(10)}
													className={`flex-1 px-3 py-1.5 text-sm rounded-md transition-colors ${
														exploreQuotesCount === 10
															? "bg-amber-600 text-white"
															: "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
													}`}
												>
													10
												</button>
												<button
													onClick={() => updateQuotesCount(20)}
													className={`flex-1 px-3 py-1.5 text-sm rounded-md transition-colors ${
														exploreQuotesCount === 20
															? "bg-amber-600 text-white"
															: "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
													}`}
												>
													20
												</button>
											</div>
										</div>
									</div>
								)}
							</div>
						</div>
						<p className="text-gray-700 dark:text-gray-300">
							Discover inspiring quotes from the most read books and save them to your personal collection
						</p>
					</div>

					{/* Signup CTA for non-authenticated users */}
					{!user && (
						<div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4 mb-6 text-center">
							<p className="text-amber-800 dark:text-amber-200">
								Love what you&apos;re finding?{" "}
								<Link href="/auth/signup" className="font-medium underline hover:text-amber-900 dark:hover:text-amber-100">
									Create a free account
								</Link>{" "}
								to save your favorites.
							</p>
						</div>
					)}

					{/* Tab Bar */}
					<div className="flex border-b border-gray-200 dark:border-gray-700 mb-6">
						<button
							onClick={() => setActiveTab("random")}
							className={`px-4 py-3 font-medium text-sm transition-colors ${
								activeTab === "random"
									? "border-b-2 border-amber-500 text-amber-700 dark:text-amber-300"
									: "text-gray-700 dark:text-gray-300 hover:text-gray-700 dark:hover:text-gray-300"
							}`}
						>
							Random Picks
						</button>
						<button
							onClick={() => setActiveTab("search")}
							className={`px-4 py-3 font-medium text-sm transition-colors ${
								activeTab === "search"
									? "border-b-2 border-amber-500 text-amber-700 dark:text-amber-300"
									: "text-gray-700 dark:text-gray-300 hover:text-gray-700 dark:hover:text-gray-300"
							}`}
						>
							Search
						</button>
					</div>

					{/* Random Picks Tab */}
					{activeTab === "random" && (
						<div>
							<div className="flex items-center justify-between mb-6">
								<p className="text-sm text-gray-700 dark:text-gray-300">
									{randomLoading ? "Loading..." : `${randomQuotes.length} quotes from diverse books`}
								</p>
								<button
									onClick={loadRandomQuotes}
									disabled={randomLoading || shuffleCooldown > 0}
									className="text-amber-700 dark:text-amber-300 hover:text-amber-800 dark:hover:text-amber-200 text-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
								>
									<svg className={`w-4 h-4 ${randomLoading ? "animate-spin" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path
											strokeLinecap="round"
											strokeLinejoin="round"
											strokeWidth={2}
											d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
										/>
									</svg>
									{randomLoading ? "Shuffling..." : shuffleCooldown > 0 ? `Wait ${shuffleCooldown}s` : "Shuffle"}
								</button>
							</div>

							<OptimizedMasonry
								quotes={randomQuotes}
								loading={randomLoading}
								getQuoteFontSizeClass={() => "text-lg"}
								isPublicView={true}
								userLikedQuoteIds={userLikedQuoteIds}
							/>

							{!randomLoading && randomQuotes.length === 0 && (
								<div className="text-center py-12">
									<svg className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
									</svg>
									<h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No quotes available</h3>
									<p className="text-gray-700 dark:text-gray-300">
										Check back later for new quotes to explore.
									</p>
								</div>
							)}
						</div>
					)}

					{/* Search Tab */}
					{activeTab === "search" && (
						<div>
							{/* Search Filters */}
							<div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-8">
								<div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
									{/* Search Quotes */}
									<div>
										<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Search Quotes</label>
										<input
											type="text"
											placeholder="Search quotes..."
											value={searchQuery}
											onChange={(e) => setSearchQuery(e.target.value)}
											className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
										/>
									</div>

									{/* Book Search */}
									<div>
										<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Book Title</label>
										<input
											type="text"
											placeholder="Search by book title..."
											value={bookSearch}
											onChange={(e) => setBookSearch(e.target.value)}
											className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
										/>
									</div>

									{/* Author Search */}
									<div>
										<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Author</label>
										<input
											type="text"
											placeholder="Search by author..."
											value={authorSearch}
											onChange={(e) => setAuthorSearch(e.target.value)}
											className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
										/>
									</div>
								</div>

								{/* Filter Actions */}
								<div className="flex justify-between items-center">
									<div className="text-sm text-gray-700 dark:text-gray-300">
										{searchLoading ? "Searching..." : hasSearched ? `${totalCount} quotes found` : "Enter search terms above"}
									</div>

									{(searchQuery || authorSearch || bookSearch) && (
										<button
											onClick={clearFilters}
											className="px-4 py-2 text-sm bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
										>
											Clear Filters
										</button>
									)}
								</div>
							</div>

							{/* Search Results or Empty State */}
							{!hasSearched ? (
								<div className="text-center py-16">
									<svg className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
									</svg>
									<h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Search for quotes</h3>
									<p className="text-gray-700 dark:text-gray-300">
										Use the filters above to find quotes by content, book title, or author
									</p>
								</div>
							) : (
								<>
									<OptimizedMasonry
										quotes={searchResults}
										loading={searchLoading}
										getQuoteFontSizeClass={() => "text-lg"}
										isPublicView={true}
										userLikedQuoteIds={userLikedQuoteIds}
									/>

									{/* Pagination */}
									{!searchLoading && searchResults.length > 0 && totalPages > 1 && (
										<div className="flex justify-center items-center space-x-4 mt-8">
											<button
												onClick={() => setPage(Math.max(1, page - 1))}
												disabled={page === 1}
												className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed transition-colors"
											>
												Previous
											</button>

											<span className="text-gray-700 dark:text-gray-300">
												Page {page} of {totalPages}
											</span>

											<button
												onClick={() => setPage(Math.min(totalPages, page + 1))}
												disabled={page === totalPages}
												className="px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed transition-colors"
											>
												Next
											</button>
										</div>
									)}

									{/* Empty Results State */}
									{!searchLoading && searchResults.length === 0 && (
										<div className="text-center py-12">
											<svg className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
												<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
											</svg>
											<h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No quotes found</h3>
											<p className="text-gray-700 dark:text-gray-300 mb-4">
												Try adjusting your search filters or search terms.
											</p>
											<button
												onClick={clearFilters}
												className="px-6 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-800 transition-colors"
											>
												Clear Filters
											</button>
										</div>
									)}
								</>
							)}
						</div>
					)}
				</div>
			</div>
		</div>
	);
}
