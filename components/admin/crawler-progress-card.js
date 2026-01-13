"use client";

/**
 * CrawlerProgressCard - Visual progress indicator for the Goodreads crawler
 * Shows 3-step progress (Connect → Extract → Save) with animated states
 */
export function CrawlerProgressCard({ phase, statusMessage, maxQuotes, minLikes }) {
	const steps = [
		{ id: "connecting", icon: "📚", label: "Connect" },
		{ id: "extracting", icon: "🔍", label: "Extract" },
		{ id: "saving", icon: "💾", label: "Save" },
	];

	const getStepStatus = (stepId) => {
		const stepOrder = ["connecting", "extracting", "saving"];
		const currentIndex = stepOrder.indexOf(phase);
		const stepIndex = stepOrder.indexOf(stepId);

		if (stepIndex < currentIndex) return "completed";
		if (stepIndex === currentIndex) return "active";
		return "pending";
	};

	return (
		<div className='bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6 mt-6'>
			{/* Header */}
			<div className='flex items-center gap-2 mb-5'>
				<span className='animate-pulse text-lg'>⚡</span>
				<h3 className='font-semibold text-gray-900 dark:text-white'>Crawling in Progress</h3>
			</div>

			{/* Steps */}
			<div className='flex items-center justify-center gap-3 sm:gap-6 mb-5'>
				{steps.map((step, index) => (
					<div key={step.id} className='flex items-center gap-2 sm:gap-4'>
						<div
							className={`flex flex-col items-center p-2 sm:p-3 rounded-lg transition-all min-w-[60px] sm:min-w-[72px] ${
								getStepStatus(step.id) === "completed"
									? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300"
									: getStepStatus(step.id) === "active"
									? "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 ring-2 ring-blue-400 dark:ring-blue-500"
									: "bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500"
							}`}
						>
							<span className='text-xl sm:text-2xl mb-1'>{step.icon}</span>
							<span className='text-xs font-medium'>{step.label}</span>
							<span className='text-xs mt-1'>
								{getStepStatus(step.id) === "completed" && <span className='text-green-600 dark:text-green-400'>✓</span>}
								{getStepStatus(step.id) === "active" && <span className='animate-pulse'>●●○</span>}
								{getStepStatus(step.id) === "pending" && <span>○</span>}
							</span>
						</div>
						{index < steps.length - 1 && <span className='text-gray-300 dark:text-gray-600 text-sm'>→</span>}
					</div>
				))}
			</div>

			{/* Status Message */}
			<div className='text-center mb-4'>
				<p className='text-sm text-gray-600 dark:text-gray-300'>{statusMessage}</p>
			</div>

			{/* Progress Bar (indeterminate) */}
			<div className='h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden mb-4'>
				<div className='h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full animate-indeterminate-progress' />
			</div>

			{/* Tip */}
			<div className='text-center text-xs text-gray-700 dark:text-gray-300'>
				💡 Saving up to {maxQuotes} quotes with {minLikes}+ likes
			</div>
		</div>
	);
}
