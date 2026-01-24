"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useToast } from "@/hooks/useToast";

export function PublicProfileDialog({ username, onClose }) {
	const { showSuccess } = useToast();
	const modalRef = useRef(null);
	const [copied, setCopied] = useState(false);

	const publicUrl = typeof window !== "undefined"
		? `${window.location.origin}/u/${username}`
		: `/u/${username}`;

	// Handle ESC key to close modal
	useEffect(() => {
		const handleKeyDown = (e) => {
			if (e.key === "Escape") {
				onClose();
			}
		};
		document.addEventListener("keydown", handleKeyDown);
		return () => document.removeEventListener("keydown", handleKeyDown);
	}, [onClose]);

	// Lock body scroll when modal is open
	useEffect(() => {
		const originalOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			document.body.style.overflow = originalOverflow;
		};
	}, []);

	// Focus modal on open
	useEffect(() => {
		modalRef.current?.focus();
	}, []);

	// Handle click outside to close
	const handleOverlayClick = (e) => {
		if (e.target === e.currentTarget) {
			onClose();
		}
	};

	const handleCopy = async () => {
		const onCopySuccess = () => {
			setCopied(true);
			showSuccess("URL copied to clipboard!");
			setTimeout(() => setCopied(false), 2000);
		};

		try {
			await navigator.clipboard.writeText(publicUrl);
			onCopySuccess();
		} catch {
			// Fallback for older browsers
			const textArea = document.createElement("textarea");
			textArea.value = publicUrl;
			document.body.appendChild(textArea);
			textArea.select();
			document.execCommand("copy");
			document.body.removeChild(textArea);
			onCopySuccess();
		}
	};

	return (
		<div
			ref={modalRef}
			className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
			role="dialog"
			aria-labelledby="public-profile-dialog-title"
			aria-modal="true"
			tabIndex={-1}
			onClick={handleOverlayClick}
		>
			<div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full shadow-xl">
				{/* Modal Header */}
				<div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
					<h3
						id="public-profile-dialog-title"
						className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2"
					>
						<span className="text-2xl" role="img" aria-label="celebration">
							🎉
						</span>
						Your Public Profile is Ready!
					</h3>
					<button
						onClick={onClose}
						className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 cursor-pointer"
						aria-label="Close dialog"
					>
						<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
						</svg>
					</button>
				</div>

				{/* Modal Content */}
				<div className="p-6">
					<p className="text-gray-700 dark:text-gray-300 mb-6">
						Your quote collection now has a public URL that you can share with friends, on social media, or anywhere!
					</p>

					{/* URL Display with Copy Button */}
					<div className="mb-6">
						<label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
							Your Public Profile URL
						</label>
						<div className="flex">
							<input
								type="text"
								value={publicUrl}
								readOnly
								className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-l-md
								         bg-gray-50 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm"
							/>
							<button
								onClick={handleCopy}
								className="px-4 py-2 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300
								         rounded-r-md hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors
								         border border-l-0 border-gray-300 dark:border-gray-600 cursor-pointer"
								aria-label={copied ? "Copied" : "Copy URL"}
							>
								{copied ? (
									<svg className="w-5 h-5 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
									</svg>
								) : (
									"Copy"
								)}
							</button>
						</div>
					</div>
				</div>

				{/* Modal Footer */}
				<div className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
					<Link
						href={`/u/${username}`}
						className="px-4 py-2 text-sm font-medium text-amber-700 dark:text-amber-300
						         hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded-lg transition-colors"
					>
						View Profile
					</Link>
					<button
						onClick={onClose}
						className="px-4 py-2 text-sm font-medium text-white bg-amber-700 hover:bg-amber-800 rounded-lg transition-colors cursor-pointer"
					>
						Got it!
					</button>
				</div>
			</div>
		</div>
	);
}
