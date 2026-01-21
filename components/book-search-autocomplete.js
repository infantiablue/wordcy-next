"use client";

import { useClickOutside } from "@/hooks/useClickOutside";
import { useDebounce } from "@/hooks/useDebounce";
import { devError } from "@/lib/utils";
import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState } from "react";

// Source badge configuration - moved outside component for performance
const getSourceBadge = (source) => {
	switch (source) {
		case "user_collection":
			return { text: "Your Collection", className: "bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-300" };
		case "explore_collection":
			return { text: "Explore", className: "bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300" };
		default:
			return null;
	}
};

/**
 * BookSearchAutocomplete - Accessible book search with keyboard navigation
 *
 * Features:
 * - Debounced search with configurable delay
 * - Keyboard navigation (ArrowUp/Down, Enter, Escape, Tab)
 * - ARIA combobox pattern for screen readers
 * - Loading state without flicker
 * - Prioritized results (user collection > explore > Google Books)
 */
export function BookSearchAutocomplete({
	value,
	onChange,
	onSelect,
	onError,
	userId,
	placeholder = "Type book title or author (min 3 characters)...",
	disabled = false,
	className = "",
	debounceMs = 100,
	minChars = 3,
	maxChars = 100,
	maxResults = 5,
}) {
	const [suggestions, setSuggestions] = useState([]);
	const [isOpen, setIsOpen] = useState(false);
	const [isLoading, setIsLoading] = useState(false);
	const [highlightedIndex, setHighlightedIndex] = useState(-1);
	const [error, setError] = useState(null);
	const [failedImages, setFailedImages] = useState(new Set());

	const containerRef = useRef(null);
	const inputRef = useRef(null);
	const listRef = useRef(null);
	const abortControllerRef = useRef(null);
	const lastSearchedQuery = useRef("");

	// Cleanup AbortController on unmount
	useEffect(() => {
		return () => {
			if (abortControllerRef.current) {
				abortControllerRef.current.abort();
			}
		};
	}, []);

	// Generate unique IDs for ARIA
	const instanceId = useId();
	const listboxId = `book-search-listbox-${instanceId}`;
	const instructionsId = `book-search-instructions-${instanceId}`;

	// Debounce the search query
	const debouncedValue = useDebounce(value?.trim() || "", debounceMs);

	// Show loading when value differs from debounced value (waiting for debounce)
	// OR when actively fetching from API
	const trimmedValue = value?.trim() || "";
	const isPending = trimmedValue.length >= minChars && trimmedValue !== debouncedValue;
	const showLoading = isPending || isLoading;

	// Close dropdown on click outside
	useClickOutside(
		containerRef,
		() => {
			setIsOpen(false);
			setHighlightedIndex(-1);
		},
		isOpen,
	);

	// Search for books when debounced value changes
	useEffect(() => {
		const trimmedQuery = debouncedValue;

		// Validate query length
		if (trimmedQuery.length > 0 && trimmedQuery.length < minChars) {
			setError(`Please enter at least ${minChars} characters`);
			setSuggestions([]);
			setIsOpen(false);
			return;
		}

		if (trimmedQuery.length > maxChars) {
			setError(`Search query is too long (max ${maxChars} characters)`);
			setSuggestions([]);
			setIsOpen(false);
			return;
		}

		if (trimmedQuery.length === 0) {
			setError(null);
			setSuggestions([]);
			setIsOpen(false);
			return;
		}

		// Skip if same as last searched query
		if (trimmedQuery === lastSearchedQuery.current) {
			return;
		}

		searchBooks(trimmedQuery);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [debouncedValue, minChars, maxChars, userId, maxResults, onError]);

	const searchBooks = async (query) => {
		// Cancel any in-flight request
		if (abortControllerRef.current) {
			abortControllerRef.current.abort();
		}

		abortControllerRef.current = new AbortController();

		setIsLoading(true);
		setError(null);
		// Keep dropdown open during loading - no flicker
		if (suggestions.length > 0) {
			setIsOpen(true);
		}

		try {
			const queryParams = new URLSearchParams({
				q: query,
				maxResults: String(maxResults),
				...(userId && { userId }),
			});

			const response = await fetch(`/api/books/search-enhanced?${queryParams}`, {
				signal: abortControllerRef.current.signal,
			});

			if (!response.ok) {
				if (response.status === 400) {
					setError("Invalid search query");
				} else if (response.status >= 500) {
					setError("Server error. Please try again later.");
				} else {
					setError("Search failed. Please try again.");
				}
				throw new Error(`HTTP error! status: ${response.status}`);
			}

			const data = await response.json();
			const results = data.results || [];

			// Check for fallback/no results
			if (results.length === 0 || (results.length > 0 && results[0].book.source === "fallback")) {
				setError("No books found. Try a different search or enter details manually.");
				setSuggestions([]);
				setIsOpen(false);
				onError?.("no_results");
			} else {
				setSuggestions(results);
				setIsOpen(true);
				setHighlightedIndex(-1);
				setError(null);
			}

			lastSearchedQuery.current = query;
		} catch (err) {
			// Ignore abort errors
			if (err.name === "AbortError") {
				return;
			}

			devError("Error searching books:", err);

			if (!error) {
				setError("Search temporarily unavailable. Please try manual entry.");
			}
			onError?.("api_error");
			lastSearchedQuery.current = query;
		} finally {
			setIsLoading(false);
		}
	};

	const handleSelect = useCallback(
		(suggestion) => {
			onSelect(suggestion);
			setIsOpen(false);
			setHighlightedIndex(-1);
			setSuggestions([]);
			lastSearchedQuery.current = suggestion.label; // Prevent re-search on selection
		},
		[onSelect],
	);

	const handleKeyDown = useCallback(
		(e) => {
			if (!isOpen || suggestions.length === 0) {
				// Allow Escape to clear input even when dropdown is closed
				if (e.key === "Escape" && value) {
					e.preventDefault();
					onChange("");
					return;
				}
				return;
			}

			switch (e.key) {
				case "ArrowDown":
					e.preventDefault();
					setHighlightedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
					break;

				case "ArrowUp":
					e.preventDefault();
					setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
					break;

				case "Enter":
					e.preventDefault();
					if (highlightedIndex >= 0 && highlightedIndex < suggestions.length) {
						handleSelect(suggestions[highlightedIndex]);
					}
					break;

				case "Escape":
					e.preventDefault();
					setIsOpen(false);
					setHighlightedIndex(-1);
					break;

				case "Tab":
					// Let natural tab behavior happen, just close dropdown
					setIsOpen(false);
					setHighlightedIndex(-1);
					break;

				case "Home":
					if (isOpen && suggestions.length > 0) {
						e.preventDefault();
						setHighlightedIndex(0);
					}
					break;

				case "End":
					if (isOpen && suggestions.length > 0) {
						e.preventDefault();
						setHighlightedIndex(suggestions.length - 1);
					}
					break;
			}
		},
		[isOpen, suggestions, highlightedIndex, handleSelect, value, onChange],
	);

	// Scroll highlighted item into view
	useEffect(() => {
		if (highlightedIndex >= 0 && listRef.current) {
			const highlightedElement = listRef.current.querySelector(`[data-index="${highlightedIndex}"]`);
			if (highlightedElement) {
				highlightedElement.scrollIntoView({ block: "nearest" });
			}
		}
	}, [highlightedIndex]);

	const handleInputChange = (e) => {
		const newValue = e.target.value;
		onChange(newValue);

		// Reset last searched to allow re-search
		if (newValue.trim() !== lastSearchedQuery.current) {
			lastSearchedQuery.current = "";
		}
	};

	const handleInputFocus = () => {
		// Show suggestions if we have them and query is valid
		if (suggestions.length > 0 && value?.trim().length >= minChars) {
			setIsOpen(true);
		} else if (value?.trim().length >= minChars && lastSearchedQuery.current !== value?.trim()) {
			// Trigger search on focus if query changed
			lastSearchedQuery.current = "";
		}
	};

	const showDropdown = isOpen && (suggestions.length > 0 || showLoading);

	return (
		<div ref={containerRef} className={`relative ${className}`}>
			{/* Screen reader instructions */}
			<span id={instructionsId} className='sr-only'>
				When results are available, use arrow keys to navigate and Enter to select.
			</span>

			<label className='block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2'>Search for Book</label>

			<div className='relative'>
				<input
					ref={inputRef}
					type='text'
					role='combobox'
					aria-expanded={showDropdown}
					aria-haspopup='listbox'
					aria-autocomplete='list'
					aria-controls={listboxId}
					aria-activedescendant={highlightedIndex >= 0 ? `book-option-${instanceId}-${highlightedIndex}` : undefined}
					aria-describedby={instructionsId}
					placeholder={placeholder}
					value={value}
					onChange={handleInputChange}
					onKeyDown={handleKeyDown}
					onFocus={handleInputFocus}
					disabled={disabled}
					className='w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-md
                   bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                   focus:ring-2 focus:ring-blue-500 focus:border-blue-500
                   disabled:opacity-50 disabled:cursor-not-allowed'
				/>

				{/* Loading indicator */}
				{showLoading && (
					<div className='absolute right-3 top-1/2 transform -translate-y-1/2 z-20'>
						<div className='animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-blue-500' />
					</div>
				)}

				{/* Search icon when not loading and empty */}
				{!showLoading && (!value || value.length === 0) && (
					<div className='absolute right-3 top-1/2 transform -translate-y-1/2'>
						<svg className='w-4 h-4 text-gray-400' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
							<path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z' />
						</svg>
					</div>
				)}

				{/* Character count indicator */}
				{!showLoading && value && value.length > 0 && value.length < minChars && (
					<div className='absolute right-3 top-1/2 transform -translate-y-1/2'>
						<span className='text-xs text-gray-400 bg-gray-100 dark:bg-gray-700 px-1 rounded'>
							{value.length}/{minChars}
						</span>
					</div>
				)}
			</div>

			{/* Error message */}
			{error && !showLoading && (
				<div className='mt-2 p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md'>
					<div className='flex items-center'>
						<svg className='w-4 h-4 text-red-600 dark:text-red-400 mr-2 shrink-0' fill='currentColor' viewBox='0 0 20 20'>
							<path
								fillRule='evenodd'
								d='M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z'
								clipRule='evenodd'
							/>
						</svg>
						<span className='text-sm text-red-700 dark:text-red-300'>{error}</span>
					</div>
				</div>
			)}

			{/* Suggestions dropdown */}
			{showDropdown && (
				<ul
					ref={listRef}
					id={listboxId}
					role='listbox'
					aria-label='Book suggestions'
					className='absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg max-h-60 overflow-y-auto'
				>
					{/* Results header */}
					<li className='px-3 py-2 text-xs text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-600 flex items-center justify-between'>
						<span>{showLoading ? "Searching..." : `${suggestions.length} result${suggestions.length !== 1 ? "s" : ""} found`}</span>
						{showLoading && <div className='animate-spin rounded-full h-3 w-3 border-t-2 border-b-2 border-blue-500' />}
					</li>

					{/* Suggestion items */}
					{suggestions.map((suggestion, index) => {
						const sourceBadge = getSourceBadge(suggestion.book.source);
						const isHighlighted = index === highlightedIndex;

						return (
							<li
								key={suggestion.value}
								id={`book-option-${instanceId}-${index}`}
								role='option'
								aria-selected={isHighlighted}
								data-index={index}
								onClick={() => handleSelect(suggestion)}
								onMouseEnter={() => setHighlightedIndex(index)}
								className={`p-3 cursor-pointer border-b border-gray-100 dark:border-gray-600 last:border-b-0 transition-colors
                  ${isHighlighted ? "bg-blue-50 dark:bg-blue-900/20" : "hover:bg-gray-50 dark:hover:bg-gray-700"}
                  ${showLoading ? "opacity-60" : ""}
                `}
							>
								<div className='flex items-center space-x-3'>
									{suggestion.book.thumbnailUrl && !failedImages.has(suggestion.book.thumbnailUrl) ? (
										<Image
											src={suggestion.book.thumbnailUrl}
											alt={suggestion.book.title}
											width={40}
											height={60}
											className='rounded shrink-0'
											style={{ height: "auto" }}
											onError={() => {
												setFailedImages((prev) => new Set([...prev, suggestion.book.thumbnailUrl]));
											}}
										/>
									) : (
										<div className='w-10 h-15 bg-gray-100 dark:bg-gray-700 rounded flex items-center justify-center shrink-0'>
											<svg className='w-4 h-4 text-gray-400' fill='currentColor' viewBox='0 0 20 20'>
												<path d='M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z' />
											</svg>
										</div>
									)}
									<div className='flex-1 min-w-0'>
										<div className='flex items-center gap-2 flex-wrap'>
											<p className='font-medium text-gray-900 dark:text-white truncate'>{suggestion.book.title}</p>
											{sourceBadge && (
												<span className={`px-2 py-0.5 text-xs rounded-full shrink-0 ${sourceBadge.className}`}>{sourceBadge.text}</span>
											)}
										</div>
										<p className='text-sm text-gray-700 dark:text-gray-300 truncate'>by {suggestion.book.author}</p>
									</div>
								</div>
							</li>
						);
					})}
				</ul>
			)}
		</div>
	);
}
