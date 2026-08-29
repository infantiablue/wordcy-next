"use client";

import { CrawlerProgressCard } from "@/components/admin/crawler-progress-card";
import { useAuth } from "@/components/auth-provider";
import Spinner from "@/components/spinner";
import { useToast } from "@/hooks/useToast";
import { isAdmin } from "@/lib/admin";
import { devError, isValidGoodreadsUrl } from "@/lib/utils";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

// Status messages for crawling progress (module-level constant to avoid re-creation)
const STATUS_MESSAGES = [
	"Connecting to Goodreads...",
	"Fetching quotes page...",
	"Extracting quote content...",
	"Checking for duplicates...",
	"Saving to database...",
];

export default function CrawlerPage() {
	const { user, supabase } = useAuth();
	const { showSuccess, showError } = useToast();
	const router = useRouter();
	const [loading, setLoading] = useState(true);

	// Crawler state
	const [crawlerForm, setCrawlerForm] = useState({
		bookTitle: "",
		author: "",
		isbn: "",
		isbn13: "",
		asin: "", // Amazon Standard Identification Number
		publicationYear: "",
		pageCount: "",
		publisher: "",
		goodreadsLink: "",
		workQuotesUrl: "", // Cached work/quotes URL from metadata API to avoid redundant fetch
		coverImageUrl: "", // Cached cover URL from metadata API (JSON-LD extraction)
		coverImage: null,
		options: {
			overrideData: true,
			downloadCover: true,
			includePageNumbers: false,
			minLikes: 5,
			maxQuotes: 50,
		},
	});
	const [crawlerLoading, setCrawlerLoading] = useState(false);
	const [crawlingSessions, setCrawlingSessions] = useState([]);
	const [sessionsLimit, setSessionsLimit] = useState(10);
	const [crawlerMessage, setCrawlerMessage] = useState("");
	const [exploreQuotesCount, setExploreQuotesCount] = useState(0);
	const [clearingExplore, setClearingExplore] = useState(false);
	const [fetchingMetadata, setFetchingMetadata] = useState(false);
	const [uploadingCover, setUploadingCover] = useState(false);
	const [duplicateInfo, setDuplicateInfo] = useState(null);
	const [metadataWarnings, setMetadataWarnings] = useState(null);
	const [crawlPhase, setCrawlPhase] = useState(null); // 'connecting' | 'extracting' | 'saving' | null
	const [statusMessageIndex, setStatusMessageIndex] = useState(0);

	const fetchCrawlingSessions = useCallback(
		async (limit = sessionsLimit) => {
			try {
				const response = await fetch(`/api/crawler?limit=${limit}`);
				if (response.ok) {
					const data = await response.json();
					setCrawlingSessions(data.sessions || []);
				}
			} catch (error) {
				devError("Error fetching crawling sessions:", error);
			}
		},
		[sessionsLimit]
	);

	useEffect(() => {
		if (!user) {
			router.push("/auth/login");
			return;
		}

		if (!isAdmin(user.email)) {
			router.push("/dashboard");
			return;
		}

		setLoading(false);
		fetchCrawlingSessions();
		fetchExploreQuotesCount();
	}, [user, router, fetchCrawlingSessions]);

	// Rotate status messages during crawling
	useEffect(() => {
		if (!crawlerLoading) {
			setStatusMessageIndex(0);
			return;
		}
		const interval = setInterval(() => {
			setStatusMessageIndex((i) => (i + 1) % STATUS_MESSAGES.length);
		}, 3000);
		return () => clearInterval(interval);
	}, [crawlerLoading]);

	// Handle sessions limit change
	const handleSessionsLimitChange = (newLimit) => {
		setSessionsLimit(newLimit);
		fetchCrawlingSessions(newLimit);
	};

	// Format date to GMT+7 timezone
	const formatDateGMT7 = (dateString) => {
		const date = new Date(dateString);
		return date.toLocaleString("en-GB", {
			timeZone: "Asia/Bangkok",
			day: "2-digit",
			month: "2-digit",
			year: "numeric",
			hour: "2-digit",
			minute: "2-digit",
			hour12: false,
		});
	};

	const fetchExploreQuotesCount = async () => {
		try {
			const response = await fetch("/api/crawled-quotes?demo=true&limit=1");
			if (response.ok) {
				const data = await response.json();
				setExploreQuotesCount(data.totalCount || 0);
			}
		} catch (error) {
			devError("Error fetching explore quotes count:", error);
		}
	};

	const clearExploreSection = async () => {
		if (!confirm("Are you sure you want to clear all quotes from the Explore section? This action cannot be undone.")) {
			return;
		}

		setClearingExplore(true);
		try {
			const response = await fetch("/api/admin/clear-explore", {
				method: "DELETE",
				headers: {
					"Content-Type": "application/json",
				},
			});

			if (response.ok) {
				const data = await response.json();
				showSuccess(`Successfully cleared ${data.deletedCount} quotes from the Explore section.`);
				await fetchExploreQuotesCount();
			} else {
				const error = await response.json();
				showError(`Failed to clear explore section: ${error.error}`);
			}
		} catch (error) {
			devError("Error clearing explore section:", error);
			showError("Failed to clear explore section");
		} finally {
			setClearingExplore(false);
		}
	};

	const handleCrawlerFormChange = (field, value) => {
		setCrawlerForm((prev) => ({
			...prev,
			[field]: value,
		}));
	};

	const handleGoodreadsUrlChange = (url) => {
		setCrawlerForm((prev) => ({
			...prev,
			goodreadsLink: url,
		}));

		// Auto-fetch metadata when URL changes and matches the required format (book/show or work/quotes)
		if (isValidGoodreadsUrl(url)) {
			fetchBookMetadata(url);
		}
	};

	const fetchBookMetadata = async (goodreadsLink) => {
		if (fetchingMetadata) return; // Prevent multiple simultaneous requests

		setFetchingMetadata(true);
		setCrawlerMessage("");
		setMetadataWarnings(null);

		try {
			const response = await fetch("/api/crawler/metadata", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ goodreadsLink }),
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || "Failed to fetch book metadata");
			}

			const data = await response.json();

			if (data.success && data.metadata) {
				// Auto-populate the form with scraped data (including new ISBN and publication fields)
				setCrawlerForm((prev) => ({
					...prev,
					bookTitle: data.metadata.bookTitle || prev.bookTitle,
					author: data.metadata.author || prev.author,
					isbn: data.metadata.isbn10 || prev.isbn,
					isbn13: data.metadata.isbn13 || prev.isbn13,
					asin: data.metadata.asin || prev.asin,
					publicationYear: data.metadata.publicationYear ? String(data.metadata.publicationYear) : prev.publicationYear,
					pageCount: data.metadata.pageCount ? String(data.metadata.pageCount) : prev.pageCount,
					publisher: data.metadata.publisher || prev.publisher,
					workQuotesUrl: data.metadata.workQuotesUrl || "", // Cache work/quotes URL to avoid redundant fetch in scrape API
					coverImageUrl: data.metadata.coverImageUrl || "", // Cache cover URL from JSON-LD extraction
				}));

				// Store any warnings from the API
				if (data.warnings && data.warnings.length > 0) {
					setMetadataWarnings(data.warnings);
				}

				// Build a more informative message with the new data
				let message = `✅ Book found: "${data.metadata.bookTitle}" by ${data.metadata.author}`;
				const details = [];
				if (data.metadata.isbn13) details.push(`ISBN-13: ${data.metadata.isbn13}`);
				else if (data.metadata.isbn) details.push(`ISBN: ${data.metadata.isbn}`);
				if (data.metadata.publicationYear) details.push(`Published: ${data.metadata.publicationYear}`);
				if (data.metadata.pageCount) details.push(`${data.metadata.pageCount} pages`);
				if (data.metadata.totalQuotesCount) details.push(`${data.metadata.totalQuotesCount} quotes available`);
				if (details.length > 0) message += ` (${details.join(", ")})`;

				// Check if book already crawled
				const dupCheck = await checkForDuplicateBook(
					data.metadata.bookTitle,
					data.metadata.author,
					data.metadata.goodreadsBookId,
					data.metadata.isbn13 || data.metadata.isbn10
				);
				if (dupCheck?.isDuplicate) {
					setDuplicateInfo(dupCheck);
					message += `\n⚠️ Warning: This book has already been crawled (${dupCheck.quotesCount} quotes exist, matched by ${dupCheck.matchedBy})`;
				} else {
					setDuplicateInfo(null);
				}

				setCrawlerMessage(message);
			} else {
				throw new Error("No metadata found");
			}
		} catch (error) {
			devError("Metadata fetch error:", error);
			setCrawlerMessage(`⚠️ Could not fetch book info: ${error.message}. Please enter manually.`);
		} finally {
			setFetchingMetadata(false);
		}
	};

	const handleCrawlerOptionChange = (option, checked) => {
		setCrawlerForm((prev) => ({
			...prev,
			options: {
				...prev.options,
				[option]: checked,
			},
		}));
	};

	const checkForDuplicateBook = async (bookTitle, author, goodreadsBookId, isbn) => {
		try {
			const params = new URLSearchParams({
				title: bookTitle || "",
				author: author || "",
				goodreadsId: goodreadsBookId || "",
				isbn: isbn || "",
			});
			const response = await fetch(`/api/crawled-quotes/check-duplicate?${params}`);
			if (response.ok) {
				return await response.json(); // { isDuplicate, quotesCount, matchedBy }
			}
		} catch (error) {
			devError("Error checking for duplicate:", error);
		}
		return null;
	};

	const handleCoverUpload = async (file) => {
		if (!file || !supabase) return null;

		// Validate file
		if (!file.type.startsWith("image/")) {
			showError("Please select an image file");
			return null;
		}

		if (file.size > 5 * 1024 * 1024) {
			showError("File size must be less than 5MB");
			return null;
		}

		setUploadingCover(true);
		try {
			const fileExt = file.name.split(".").pop();
			const fileName = `book-cover-${Date.now()}-${Math.random()}.${fileExt}`;
			const filePath = `book-covers/${fileName}`;

			const { error: uploadError } = await supabase.storage.from("book-covers").upload(filePath, file);

			if (uploadError) {
				devError("Error uploading cover:", uploadError);
				showError("Failed to upload cover image");
				return null;
			}

			const {
				data: { publicUrl },
			} = supabase.storage.from("book-covers").getPublicUrl(filePath);

			return publicUrl;
		} catch (error) {
			devError("Error uploading cover:", error);
			showError("Failed to upload cover image");
			return null;
		} finally {
			setUploadingCover(false);
		}
	};

	const handleCrawlerSubmit = async (e) => {
		e.preventDefault();

		// Check for duplicate book and confirm before proceeding
		if (duplicateInfo?.isDuplicate) {
			if (
				!confirm(
					`This book has already been crawled (${duplicateInfo.quotesCount} quotes exist, matched by ${duplicateInfo.matchedBy}).\n\nDo you want to crawl it again?`
				)
			) {
				return;
			}
		}

		setCrawlerLoading(true);
		setCrawlerMessage("");
		setCrawlPhase("connecting");

		try {
			// Step 1: Upload cover image if provided
			let uploadedCoverUrl = null;
			if (crawlerForm.coverImage) {
				setCrawlerMessage("Uploading cover image...");
				uploadedCoverUrl = await handleCoverUpload(crawlerForm.coverImage);
				if (!uploadedCoverUrl) {
					throw new Error("Failed to upload cover image");
				}
			}

			// Step 2: Create crawling session
			const response = await fetch("/api/crawler", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					bookTitle: crawlerForm.bookTitle,
					author: crawlerForm.author,
					isbn: crawlerForm.isbn,
					goodreadsLink: crawlerForm.goodreadsLink,
					coverImageUrl: uploadedCoverUrl,
					options: crawlerForm.options,
				}),
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.error || "Failed to create crawling session");
			}

			const sessionData = await response.json();
			setCrawlPhase("extracting");

			// Step 3: Start the actual scraping
			const scrapeResponse = await fetch("/api/crawler/scrape", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					sessionId: sessionData.sessionId,
					goodreadsLink: crawlerForm.goodreadsLink,
					workQuotesUrl: crawlerForm.workQuotesUrl || null, // Pass cached URL to avoid redundant fetch
					bookData: {
						bookTitle: crawlerForm.bookTitle,
						author: crawlerForm.author,
						isbn: crawlerForm.isbn || null, // ISBN-10 only
						isbn13: crawlerForm.isbn13,
						asin: crawlerForm.asin || null,
						publicationYear: crawlerForm.publicationYear ? parseInt(crawlerForm.publicationYear) : null,
						pageCount: crawlerForm.pageCount ? parseInt(crawlerForm.pageCount) : null,
						publisher: crawlerForm.publisher || null,
						coverImageUrl: uploadedCoverUrl || crawlerForm.coverImageUrl, // Manual upload or metadata cover
						options: crawlerForm.options,
					},
				}),
			});

			if (!scrapeResponse.ok) {
				const error = await scrapeResponse.json();
				throw new Error(error.error || "Failed to scrape quotes");
			}

			const scrapeData = await scrapeResponse.json();
			setCrawlPhase("saving");
			setCrawlerMessage(`Scraping completed! Found ${scrapeData.results.quotesFound} English quotes, saved ${scrapeData.results.quotesSaved}, rejected ${scrapeData.results.nonEnglishQuotesRejected} non-English quotes.`);

			// Reset form, duplicate info, and warnings
			setCrawlerForm({
				bookTitle: "",
				author: "",
				isbn: "",
				isbn13: "",
				asin: "",
				publicationYear: "",
				pageCount: "",
				publisher: "",
				goodreadsLink: "",
				workQuotesUrl: "",
				coverImageUrl: "",
				coverImage: null,
				options: {
					overrideData: true,
					downloadCover: true,
					includePageNumbers: false,
					minLikes: 5,
					maxQuotes: 50,
				},
			});
			setDuplicateInfo(null);
			setMetadataWarnings(null);

			// Clear file input
			const fileInput = document.getElementById("coverImage");
			if (fileInput) {
				fileInput.value = "";
			}

			// Refresh sessions
			await fetchCrawlingSessions();
		} catch (error) {
			devError("Crawler error:", error);
			setCrawlerMessage(`Error: ${error.message}`);
		} finally {
			setCrawlerLoading(false);
			setCrawlPhase(null);
		}
	};

	if (!user || !isAdmin(user.email)) {
		return (
			<div className='min-h-screen flex items-center justify-center'>
				<div className='text-center'>
					<h1 className='text-2xl font-bold text-red-600 mb-4'>Access Denied</h1>
					<p className='text-gray-700 dark:text-gray-300 mb-4'>You don&apos;t have permission to access this page.</p>
					<Link href='/dashboard' className='inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors'>
						Go to Dashboard
					</Link>
				</div>
			</div>
		);
	}

	if (loading) {
		return (
			<div className='min-h-screen flex items-center justify-center'>
				<div className='animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500'></div>
			</div>
		);
	}

	return (
		<div className='min-h-screen'>
			<div className='container mx-auto px-4 py-8'>
				<div className='max-w-7xl mx-auto'>
					{/* Header */}
					<div className='flex items-center justify-between mb-8'>
						<div>
							<h1 className='text-3xl font-bold text-gray-900 dark:text-white'>Quote Crawler</h1>
							<p className='text-gray-700 dark:text-gray-300 mt-2'>Extract quotes from Goodreads books</p>
						</div>
						<div className='flex space-x-4'>
							<Link href='/admin' className='px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition-colors'>
								← Back to Admin
							</Link>
							<Link href='/admin/books-management' className='px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors'>
								Books Management
							</Link>
						</div>
					</div>

					{/* Quote Crawler Section */}
					<div className='bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-8'>
						<div className='mb-6'>
							<h2 className='text-xl font-semibold text-gray-900 dark:text-white mb-2'>Goodreads Quote Crawler</h2>
							<p className='text-sm text-gray-700 dark:text-gray-300'>Extract English-language quotes from Goodreads work/quotes pages and add them to the database</p>
						</div>

						{crawlerMessage && (
							<div
								className={`p-3 rounded-lg mb-4 ${
									crawlerMessage.includes("Error") || crawlerMessage.includes("⚠️")
										? "bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-200"
										: crawlerMessage.includes("✅")
										? "bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-200"
										: "bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-200"
								}`}
							>
								{crawlerMessage}
							</div>
						)}

						{metadataWarnings && metadataWarnings.length > 0 && (
							<div className='p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg mb-4'>
								<div className='flex items-start space-x-2'>
									<svg className='w-5 h-5 text-amber-700 dark:text-amber-300 mt-0.5 flex-shrink-0' fill='currentColor' viewBox='0 0 20 20'>
										<path
											fillRule='evenodd'
											d='M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z'
											clipRule='evenodd'
										/>
									</svg>
									<div>
										<h4 className='text-sm font-medium text-amber-800 dark:text-amber-200'>Metadata Warning</h4>
										{metadataWarnings.map((warning, index) => (
											<p key={index} className='text-sm text-amber-700 dark:text-amber-300 mt-1'>
												{warning.message}
												{warning.bookShowUrl && (
													<a
														href={warning.bookShowUrl}
														target='_blank'
														rel='noopener noreferrer'
														className='ml-1 underline hover:text-amber-900 dark:hover:text-amber-100'
													>
														View on Goodreads
													</a>
												)}
											</p>
										))}
									</div>
								</div>
							</div>
						)}

						<form onSubmit={handleCrawlerSubmit} className='space-y-4'>
							{fetchingMetadata && (
								<div className='flex items-center gap-2 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-md text-blue-700 dark:text-blue-300 text-sm'>
									<Spinner size='sm' />
									Fetching book details from Goodreads...
								</div>
							)}

							{/* Goodreads Link - First field for auto-fetching */}
							<div>
								<label htmlFor='goodreadsLink' className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
									Goodreads URL * (Auto-fetches book info)
								</label>
								<input
									type='url'
									id='goodreadsLink'
									required
									value={crawlerForm.goodreadsLink}
									onChange={(e) => handleGoodreadsUrlChange(e.target.value)}
									className={`w-full px-3 py-2 border rounded-md focus:ring-2 focus:border-blue-500 text-gray-900 dark:text-white ${
										crawlerForm.goodreadsLink && !isValidGoodreadsUrl(crawlerForm.goodreadsLink)
											? "border-red-300 dark:border-red-600 bg-red-50 dark:bg-red-900/20 focus:ring-red-500"
											: "border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 focus:ring-blue-500"
									}`}
									placeholder='https://goodreads.com/book/show/123456'
									disabled={crawlerLoading || fetchingMetadata}
								/>
								{crawlerForm.goodreadsLink && !isValidGoodreadsUrl(crawlerForm.goodreadsLink) ? (
									<p className='text-xs text-red-600 dark:text-red-400 mt-1'>
										❌ Invalid format. Use book/show or work/quotes URL
									</p>
								) : (
									<p className='text-xs text-gray-700 dark:text-gray-300 mt-1'>
										Accepts /book/show/ (recommended) or /work/quotes/ URLs
									</p>
								)}
							</div>

							<div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
								{/* Book Title */}
								<div>
									<label htmlFor='bookTitle' className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
										Book Title * (Auto-filled from Goodreads)
									</label>
									<input
										type='text'
										id='bookTitle'
										required
										value={crawlerForm.bookTitle}
										onChange={(e) => handleCrawlerFormChange("bookTitle", e.target.value)}
										className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
										placeholder='Will be auto-filled from Goodreads URL'
										disabled={crawlerLoading || fetchingMetadata}
										readOnly={fetchingMetadata}
									/>
								</div>

								{/* Author */}
								<div>
									<label htmlFor='author' className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
										Author * (Auto-filled from Goodreads)
									</label>
									<input
										type='text'
										id='author'
										required
										value={crawlerForm.author}
										onChange={(e) => handleCrawlerFormChange("author", e.target.value)}
										className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
										placeholder='Will be auto-filled from Goodreads URL'
										disabled={crawlerLoading || fetchingMetadata}
										readOnly={fetchingMetadata}
									/>
								</div>

								{/* ISBN-13 */}
								<div>
									<label htmlFor='isbn13' className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
										ISBN-13
									</label>
									<input
										type='text'
										id='isbn13'
										value={crawlerForm.isbn13}
										onChange={(e) => handleCrawlerFormChange("isbn13", e.target.value)}
										className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
										placeholder='Will be auto-filled from Goodreads'
										disabled={crawlerLoading || fetchingMetadata}
										readOnly={fetchingMetadata}
									/>
								</div>

								{/* ISBN-10 (fallback) */}
								<div>
									<label htmlFor='isbn' className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
										ISBN-10
									</label>
									<input
										type='text'
										id='isbn'
										value={crawlerForm.isbn}
										onChange={(e) => handleCrawlerFormChange("isbn", e.target.value)}
										className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
										placeholder='ISBN-10 (optional)'
										disabled={crawlerLoading}
									/>
								</div>

								{/* ASIN */}
								<div>
									<label htmlFor='asin' className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
										ASIN
									</label>
									<input
										type='text'
										id='asin'
										value={crawlerForm.asin}
										onChange={(e) => handleCrawlerFormChange("asin", e.target.value)}
										className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
										placeholder='Amazon ASIN (optional)'
										disabled={crawlerLoading}
									/>
								</div>

								{/* Publication Year */}
								<div>
									<label htmlFor='publicationYear' className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
										Publication Year
									</label>
									<input
										type='number'
										id='publicationYear'
										value={crawlerForm.publicationYear}
										onChange={(e) => handleCrawlerFormChange("publicationYear", e.target.value)}
										className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
										placeholder='e.g., 2010'
										min='1000'
										max='2100'
										disabled={crawlerLoading || fetchingMetadata}
										readOnly={fetchingMetadata}
									/>
								</div>

								{/* Publisher */}
								<div>
									<label htmlFor='publisher' className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
										Publisher
									</label>
									<input
										type='text'
										id='publisher'
										value={crawlerForm.publisher}
										onChange={(e) => handleCrawlerFormChange("publisher", e.target.value)}
										className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
										placeholder='Publisher name (optional)'
										disabled={crawlerLoading || fetchingMetadata}
										readOnly={fetchingMetadata}
									/>
								</div>

								{/* Page Count */}
								<div>
									<label htmlFor='pageCount' className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
										Page Count
									</label>
									<input
										type='number'
										id='pageCount'
										value={crawlerForm.pageCount}
										onChange={(e) => handleCrawlerFormChange("pageCount", e.target.value)}
										className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
										placeholder='e.g., 279'
										min='1'
										disabled={crawlerLoading || fetchingMetadata}
										readOnly={fetchingMetadata}
									/>
								</div>
							</div>

							{/* Cover Image Upload */}
							<div>
								<label htmlFor='coverImage' className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>
									Book Cover Image
								</label>
								<input
									type='file'
									id='coverImage'
									accept='image/*'
									onChange={(e) => handleCrawlerFormChange("coverImage", e.target.files[0])}
									className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
									disabled={crawlerLoading}
								/>
								{crawlerForm.coverImage ? (
									<p className='text-xs text-green-600 dark:text-green-400 mt-1'>
										Selected: {crawlerForm.coverImage.name} ({Math.round(crawlerForm.coverImage.size / 1024)}KB)
									</p>
								) : (
									<p className='text-xs text-gray-700 dark:text-gray-300 mt-1'>
										Upload a book cover image (optional). Will be used if Goodreads cover is not available.
									</p>
								)}
							</div>

							{/* Crawler Options */}
							<div className='bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4'>
								<h3 className='text-sm font-medium text-gray-900 dark:text-white mb-3'>Crawler Options</h3>
								<div className='space-y-3'>
									<label className='flex items-center'>
										<input
											type='checkbox'
											checked={crawlerForm.options.overrideData}
											onChange={(e) => handleCrawlerOptionChange("overrideData", e.target.checked)}
											className='rounded border-gray-300 text-blue-600 focus:ring-blue-500'
											disabled={crawlerLoading}
										/>
										<span className='ml-2 text-sm text-gray-700 dark:text-gray-300'>Override existing data with crawled information</span>
									</label>
									<label className='flex items-center'>
										<input
											type='checkbox'
											checked={crawlerForm.options.downloadCover}
											onChange={(e) => handleCrawlerOptionChange("downloadCover", e.target.checked)}
											className='rounded border-gray-300 text-blue-600 focus:ring-blue-500'
											disabled={crawlerLoading}
										/>
										<span className='ml-2 text-sm text-gray-700 dark:text-gray-300'>Download and save book cover from Goodreads</span>
									</label>
									<label className='flex items-center'>
										<input
											type='checkbox'
											checked={crawlerForm.options.includePageNumbers}
											onChange={(e) => handleCrawlerOptionChange("includePageNumbers", e.target.checked)}
											className='rounded border-gray-300 text-blue-600 focus:ring-blue-500'
											disabled={crawlerLoading}
										/>
										<span className='ml-2 text-sm text-gray-700 dark:text-gray-300'>Include page numbers if available</span>
									</label>
								</div>

								{/* Quote Filtering Options */}
								<div className='grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-200 dark:border-gray-600'>
									<div>
										<label htmlFor='minLikes' className='block text-sm text-gray-700 dark:text-gray-300 mb-1'>
											Min Likes (filter)
										</label>
										<input
											type='number'
											id='minLikes'
											min='0'
											value={crawlerForm.options.minLikes}
											onChange={(e) => handleCrawlerOptionChange("minLikes", isNaN(e.target.valueAsNumber) ? 5 : e.target.valueAsNumber)}
											className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm'
											disabled={crawlerLoading}
										/>
										<p className='text-xs text-gray-700 dark:text-gray-300 mt-1'>Only save quotes with this many likes</p>
									</div>
									<div>
										<label htmlFor='maxQuotes' className='block text-sm text-gray-700 dark:text-gray-300 mb-1'>
											Max Quotes
										</label>
										<input
											type='number'
											id='maxQuotes'
											min='1'
											max='500'
											value={crawlerForm.options.maxQuotes}
											onChange={(e) => handleCrawlerOptionChange("maxQuotes", isNaN(e.target.valueAsNumber) ? 50 : e.target.valueAsNumber)}
											className='w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm'
											disabled={crawlerLoading}
										/>
										<p className='text-xs text-gray-700 dark:text-gray-300 mt-1'>Maximum quotes to save (uses pagination)</p>
									</div>
								</div>
							</div>

							{/* Workflow Status */}
							<div className='bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4'>
								<h3 className='text-sm font-medium text-blue-900 dark:text-blue-100 mb-2'>Crawling Workflow</h3>
								<div className='flex items-center space-x-4 text-xs'>
									<div
										className={`flex items-center space-x-1 ${crawlerForm.goodreadsLink ? "text-green-600 dark:text-green-400" : "text-gray-400"}`}
									>
										<span>{crawlerForm.goodreadsLink ? "✅" : "⭕"}</span>
										<span>URL Entered</span>
									</div>
									<span className='text-gray-300'>→</span>
									<div
										className={`flex items-center space-x-1 ${
											crawlerForm.bookTitle && crawlerForm.author
												? "text-green-600 dark:text-green-400"
												: fetchingMetadata
												? "text-blue-600 dark:text-blue-400"
												: "text-gray-400"
										}`}
									>
										<span>{crawlerForm.bookTitle && crawlerForm.author ? "✅" : fetchingMetadata ? "🔄" : "⭕"}</span>
										<span>Book Info Fetched</span>
									</div>
									<span className='text-gray-300'>→</span>
									<div className={`flex items-center space-x-1 ${crawlerLoading ? "text-blue-600 dark:text-blue-400" : "text-gray-400"}`}>
										<span>{crawlerLoading ? "🔄" : "⭕"}</span>
										<span>Quotes Crawled</span>
									</div>
								</div>
							</div>

							{/* Action Buttons */}
							<div className='flex gap-3 pt-4'>
								<button
									type='submit'
									disabled={crawlerLoading || fetchingMetadata || !crawlerForm.bookTitle || !crawlerForm.author}
									className='flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed'
								>
									{crawlerLoading ? (
										<div className='flex items-center justify-center space-x-2'>
											<div className='animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white'></div>
											<span>Crawling...</span>
										</div>
									) : (
										"Start Crawling"
									)}
								</button>
								<button
									type='button'
									disabled={crawlerLoading || fetchingMetadata}
									className='px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-400 dark:hover:bg-gray-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed'
								>
									Preview
								</button>
							</div>
						</form>

						{/* Progress Card - shown during crawling */}
						{crawlerLoading && (
							<CrawlerProgressCard
								phase={crawlPhase}
								statusMessage={STATUS_MESSAGES[statusMessageIndex]}
								maxQuotes={crawlerForm.options.maxQuotes}
								minLikes={crawlerForm.options.minLikes}
							/>
						)}
					</div>

					{/* Explore Section Management */}
					<div className='bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-8'>
						<div className='flex items-center justify-between mb-6'>
							<div>
								<h2 className='text-xl font-semibold text-gray-900 dark:text-white mb-2'>Explore Section Management</h2>
								<p className='text-sm text-gray-700 dark:text-gray-300'>Manage crawled quotes in the public Explore section</p>
							</div>
							<div className='text-right'>
								<div className='text-2xl font-bold text-blue-600 dark:text-blue-400'>{exploreQuotesCount}</div>
								<div className='text-sm text-gray-700 dark:text-gray-300'>quotes in Explore</div>
							</div>
						</div>

						<div className='flex items-center justify-between'>
							<p className='text-sm text-gray-700 dark:text-gray-300'>
								Clear all crawled quotes from the public Explore section. This will not affect user quotes.
							</p>
							<button
								onClick={clearExploreSection}
								disabled={clearingExplore || exploreQuotesCount === 0}
								className='px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed'
							>
								{clearingExplore ? (
									<div className='flex items-center space-x-2'>
										<div className='animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white'></div>
										<span>Clearing...</span>
									</div>
								) : (
									"Clear Explore Section"
								)}
							</button>
						</div>
					</div>

					{/* Recent Crawling Sessions */}
					{crawlingSessions.length > 0 && (
						<div className='bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6'>
							<div className='flex items-center justify-between mb-4'>
								<h2 className='text-xl font-semibold text-gray-900 dark:text-white'>Recent Crawling Sessions</h2>
								<div className='flex items-center space-x-2'>
									<label htmlFor='sessionsLimit' className='text-sm text-gray-700 dark:text-gray-300'>
										Show:
									</label>
									<select
										id='sessionsLimit'
										value={sessionsLimit}
										onChange={(e) => handleSessionsLimitChange(Number(e.target.value))}
										className='px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500'
									>
										<option value={10}>10</option>
										<option value={25}>25</option>
										<option value={50}>50</option>
									</select>
								</div>
							</div>
							<div className='overflow-x-auto'>
								<table className='w-full'>
									<thead>
										<tr className='border-b border-gray-200 dark:border-gray-700'>
											<th className='text-left py-2 px-3 font-medium text-gray-900 dark:text-white'>Status</th>
											<th className='text-left py-2 px-3 font-medium text-gray-900 dark:text-white'>Book Title</th>
											<th className='text-left py-2 px-3 font-medium text-gray-900 dark:text-white'>Found</th>
											<th className='text-left py-2 px-3 font-medium text-gray-900 dark:text-white'>Saved</th>
											<th className='text-left py-2 px-3 font-medium text-gray-900 dark:text-white'>Created (GMT+7)</th>
										</tr>
									</thead>
									<tbody>
										{crawlingSessions.map((session) => (
											<tr key={session.id} className='border-b border-gray-100 dark:border-gray-700'>
												<td className='py-2 px-3'>
													<span
														className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
															session.status === "completed"
																? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
																: session.status === "failed"
																? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
																: session.status === "running"
																? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
																: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200"
														}`}
													>
														{session.status}
													</span>
												</td>
												<td className='py-2 px-3 text-gray-900 dark:text-white'>
													<span className='block' title={session.book_title || "-"}>
														{session.book_title
															? session.book_title.length > 50
																? session.book_title.slice(0, 50) + "..."
																: session.book_title
															: "-"}
													</span>
												</td>
												<td className='py-2 px-3 text-gray-900 dark:text-white'>{session.total_quotes_found || 0}</td>
												<td className='py-2 px-3 text-gray-900 dark:text-white'>{session.total_quotes_saved || 0}</td>
												<td className='py-2 px-3 text-gray-900 dark:text-white whitespace-nowrap'>{formatDateGMT7(session.created_at)}</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
						</div>
					)}
				</div>
			</div>
		</div>
	);
}
