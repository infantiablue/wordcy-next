"use client";

import { useAuth } from "@/components/auth-provider";
import { OptimizedMasonry } from "@/components/optimized-masonry";
import { useClickOutside } from "@/hooks/useClickOutside";
import { useFetchUserLikes } from "@/hooks/useFetchUserLikes";
import { useToast } from "@/hooks/useToast";
import { devError } from "@/lib/utils";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState, useRef, useCallback } from "react";

function QuotesPageContent() {
	// Use profile from auth context instead of fetching separately
	const { user, profile, supabase } = useAuth();
	const { showSuccess, showError } = useToast();
	const searchParams = useSearchParams();
	const router = useRouter();

	// Get initial page from URL with validation
	const pageParam = searchParams.get("page");
	const parsedPage = parseInt(pageParam || "1");
	const isValidPage = !pageParam || (!isNaN(parsedPage) && parsedPage >= 1);
	const initialPage = isValidPage ? (parsedPage || 1) : 1;

	const [quotes, setQuotes] = useState([]);
	const [loading, setLoading] = useState(true);
	const [editingQuote, setEditingQuote] = useState(null);
	const [page, setPage] = useState(initialPage);
	const [invalidPageParam, setInvalidPageParam] = useState(!isValidPage);
	const [totalPages, setTotalPages] = useState(1);
	const [totalCount, setTotalCount] = useState(0);
	const [quotesPerPage, setQuotesPerPage] = useState(10);
	const [showSettings, setShowSettings] = useState(false);
	const settingsRef = useRef(null);
	const [editFormData, setEditFormData] = useState({
		content: "",
		pageNumber: "",
		isPublic: true,
	});

	// Close settings dropdown when clicking outside
	const closeSettings = useCallback(() => setShowSettings(false), []);
	useClickOutside(settingsRef, closeSettings, showSettings);

	// Track user's liked quotes using shared hook
	const { userLikedQuoteIds } = useFetchUserLikes(user, supabase);

	// Local pinned quotes state — synced from profile
	const [pinnedQuotes, setPinnedQuotes] = useState([])

	// Load profile settings when available
	useEffect(() => {
		if (profile?.quotes_per_page) {
			setQuotesPerPage(profile.quotes_per_page);
		}
		if (profile?.pinned_quotes) {
			setPinnedQuotes(profile.pinned_quotes)
		}
	}, [profile]);

	// Sync page state with URL changes (for browser back/forward)
	useEffect(() => {
		const urlPageParam = searchParams.get("page");
		const urlPage = parseInt(urlPageParam || "1");
		const isValid = !urlPageParam || (!isNaN(urlPage) && urlPage >= 1);

		setInvalidPageParam(!isValid);

		if (isValid && urlPage !== page) {
			setPage(urlPage || 1);
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [searchParams]);

	useEffect(() => {
		if (user && supabase) {
			fetchQuotes();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [user, supabase, profile, page, quotesPerPage]);

	const getQuoteFontSizeClass = () => {
		const fontSize = profile?.quote_font_size || "medium";
		switch (fontSize) {
			case "large":
				return "text-lg";
			case "extra-large":
				return "text-xl";
			default:
				return "text-md";
		}
	};

	/**
	 * Fetch user's saved quotes from user_saves junction table
	 * This includes both user-created quotes and saved crawled quotes
	 */
	const fetchQuotes = async () => {
		try {
			setLoading(true);
			const offset = (page - 1) * quotesPerPage;

			// Get total count first
			const { count, error: countError } = await supabase
				.from("user_saves")
				.select("id", { count: "exact", head: true })
				.eq("user_id", user.id);

			if (countError) {
				devError("Error fetching count:", countError);
			} else {
				setTotalCount(count || 0);
				setTotalPages(Math.ceil((count || 0) / quotesPerPage));
			}

			// Query user_saves to get paginated quotes the user has saved
			const { data: saves, error } = await supabase
				.from("user_saves")
				.select(
					`
          id,
          notes,
          created_at,
          quotes (
            id,
            content,
            page_number,
            is_public,
            source,
            save_count,
            like_count,
            created_at,
            user_id,
            books (
              id,
              title,
              author,
              cover_url,
              thumbnail_url
            )
          )
        `
				)
				.eq("user_id", user.id)
				.order("created_at", { ascending: false })
				.range(offset, offset + quotesPerPage - 1);

			if (error) {
				devError("Error fetching quotes:", error);
				return;
			}

			// Transform to match expected quote format
			const transformedQuotes = (saves || []).map((save) => ({
				...save.quotes,
				save_id: save.id, // Keep track of the user_save ID for deletion
				user_notes: save.notes,
				saved_at: save.created_at,
				// For user's own quotes (source='user' and user_id matches), allow editing
				canEdit: save.quotes?.source === "user" && save.quotes?.user_id === user.id,
			}));

			setQuotes(transformedQuotes);
		} catch (error) {
			devError("Error fetching quotes:", error);
		} finally {
			setLoading(false);
		}
	};

	const handleEdit = (quote) => {
		// Only allow editing user's own quotes
		if (!quote.canEdit) {
			showError("You can only edit quotes you created");
			return;
		}
		setEditingQuote(quote.id);
		setEditFormData({
			content: quote.content,
			pageNumber: quote.page_number || "",
			isPublic: quote.is_public,
		});
	};

	const handleSaveEdit = async (quoteId) => {
		try {
			const { error } = await supabase
				.from("quotes")
				.update({
					content: editFormData.content,
					page_number: editFormData.pageNumber ? parseInt(editFormData.pageNumber) : null,
					is_public: editFormData.isPublic,
				})
				.eq("id", quoteId)
				.eq("user_id", user.id);

			if (error) {
				devError("Error updating quote:", error);
				showError("Failed to update quote");
				return;
			}

			setEditingQuote(null);
			showSuccess("Quote updated successfully!");
			fetchQuotes();
		} catch (error) {
			devError("Error updating quote:", error);
			showError("Failed to update quote");
		}
	};

	const handleCancelEdit = () => {
		setEditingQuote(null);
		setEditFormData({ content: "", pageNumber: "", isPublic: true });
	};

	/**
	 * Handle unsave - remove quote from local state immediately
	 * Called by SaveButton when user clicks to unsave
	 */
	const handleUnsave = (quoteId) => {
		setQuotes((prev) => prev.filter((q) => q.id !== quoteId));
		showSuccess("Quote removed from collection");
	};

	/**
	 * Handle page change with URL sync
	 */
	const handlePageChange = (newPage) => {
		setPage(newPage);
		router.push(`/quotes?page=${newPage}`, { scroll: false });
	};

	/**
	 * Update quotes per page preference and persist to profile
	 */
	const updateQuotesPerPage = async (newCount) => {
		setQuotesPerPage(newCount);
		setShowSettings(false);
		// Reset to first page when changing count
		setPage(1);
		router.push("/quotes?page=1", { scroll: false });

		// Save to profile if logged in
		if (user && supabase) {
			try {
				await supabase
					.from("profiles")
					.update({ quotes_per_page: newCount })
					.eq("id", user.id);
			} catch (error) {
				devError("Error saving quotes per page setting:", error);
			}
		}
	};

	if (!user) {
		return (
			<div className='min-h-screen flex items-center justify-center'>
				<div className='text-center'>
					<h1 className='text-2xl font-bold text-gray-900 dark:text-white mb-4'>Please sign in to view your quotes</h1>
					<Link href='/auth/login' className='inline-block px-6 py-3 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-lg hover:from-amber-700 hover:to-orange-700 transition-colors shadow-lg shadow-amber-500/25'>
						Sign In
					</Link>
				</div>
			</div>
		);
	}

	// Show error for invalid page parameter
	if (invalidPageParam) {
		return (
			<div className='min-h-screen flex items-center justify-center'>
				<div className='text-center'>
					<svg className='w-16 h-16 text-amber-500 mx-auto mb-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
						<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z' />
					</svg>
					<h1 className='text-2xl font-bold text-gray-900 dark:text-white mb-2'>Invalid Page</h1>
					<p className='text-gray-700 dark:text-gray-300 mb-6'>The page parameter &quot;{searchParams.get("page")}&quot; is not valid.</p>
					<Link href='/quotes' className='inline-block px-6 py-3 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-lg hover:from-amber-700 hover:to-orange-700 transition-colors shadow-lg shadow-amber-500/25'>
						Go to My Quotes
					</Link>
				</div>
			</div>
		);
	}

	return (
		<div className='min-h-screen'>
			<div className='container mx-auto px-4 py-8'>
				<div className='max-w-6xl mx-auto'>
					<div className='flex justify-between items-center mb-8'>
						<div>
							<h1 className='text-3xl font-bold text-gray-900 dark:text-white mb-2'>My Quotes</h1>
							<p className='text-gray-700 dark:text-gray-300'>
								{totalCount > 0
									? `Your personal collection of ${totalCount} quote${totalCount === 1 ? '' : 's'}`
									: 'Your personal collection of favorite quotes'}
							</p>
						</div>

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
											Quotes per page
										</p>
										<div className="flex gap-2">
											{[10, 20, 50].map((count) => (
												<button
													key={count}
													onClick={() => updateQuotesPerPage(count)}
													className={`flex-1 px-3 py-1.5 text-sm rounded-md transition-colors ${
														quotesPerPage === count
															? "bg-amber-600 text-white"
															: "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
													}`}
												>
													{count}
												</button>
											))}
										</div>
									</div>
								</div>
							)}
						</div>
					</div>

					{/* Optimized Masonry Grid with progressive loading and LCP optimization */}
					<OptimizedMasonry
						quotes={quotes}
						loading={loading}
						onEdit={handleEdit}
						editingQuote={editingQuote}
						editFormData={editFormData}
						onEditSubmit={handleSaveEdit}
						onEditCancel={handleCancelEdit}
						onEditFormChange={setEditFormData}
						getQuoteFontSizeClass={getQuoteFontSizeClass}
						isPublicView={false}
						userLikedQuoteIds={userLikedQuoteIds}
						onUnsave={handleUnsave}
						pinnedQuotes={pinnedQuotes}
						onPinnedChange={setPinnedQuotes}
					/>

					{/* Pagination */}
					{!loading && quotes.length > 0 && totalPages > 1 && (
						<div className='flex justify-center items-center gap-4 mt-8'>
							<button
								onClick={() => handlePageChange(Math.max(1, page - 1))}
								disabled={page === 1}
								className='px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed'
							>
								Previous
							</button>
							<span className='text-gray-700 dark:text-gray-300'>
								Page {page} of {totalPages}
							</span>
							<button
								onClick={() => handlePageChange(Math.min(totalPages, page + 1))}
								disabled={page === totalPages}
								className='px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed'
							>
								Next
							</button>
						</div>
					)}

					{/* Empty State */}
					{!loading && quotes.length === 0 && (
						<div className='text-center py-12'>
							<svg className='w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
								<path
									strokeLinecap='round'
									strokeLinejoin='round'
									strokeWidth={2}
									d='M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253'
								/>
							</svg>
							<h3 className='text-lg font-semibold text-gray-900 dark:text-white mb-2'>Your library is empty</h3>
							<p className='text-gray-700 dark:text-gray-300 mb-4'>Paste a quote to generate your first share-image, or browse what others are curating.</p>
							<div className='flex justify-center space-x-4'>
								<Link href='/quotes/new' className='px-6 py-2 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-lg hover:from-amber-700 hover:to-orange-700 transition-colors shadow-lg shadow-amber-500/25'>
									Paste a quote
								</Link>
								<Link
									href='/explore'
									className='px-6 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors'
								>
									Browse public quotes
								</Link>
							</div>
						</div>
					)}
				</div>
			</div>
		</div>
	);
}

export default function QuotesPage() {
	return (
		<Suspense fallback={null}>
			<QuotesPageContent />
		</Suspense>
	);
}
