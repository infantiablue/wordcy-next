'use client'

/**
 * TopicSelector - Multi-select topic picker for onboarding
 * Shows topics as toggleable pills with visual feedback
 */
export function TopicSelector({
  topics = [],
  selectedTopics = [],
  onSelectionChange,
  minSelection = 1,
  maxSelection = 3
}) {
  const handleToggle = (slug) => {
    const isSelected = selectedTopics.includes(slug)

    if (isSelected) {
      // Remove from selection
      onSelectionChange(selectedTopics.filter(t => t !== slug))
    } else {
      // Add to selection (if not at max)
      if (selectedTopics.length < maxSelection) {
        onSelectionChange([...selectedTopics, slug])
      }
    }
  }

  const isAtMax = selectedTopics.length >= maxSelection

  return (
    <div>
      {/* Selection counter */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-gray-700 dark:text-gray-300">
          Select {minSelection}-{maxSelection} topics that interest you
        </p>
        <span className={`text-sm font-medium ${
          selectedTopics.length >= minSelection
            ? 'text-green-600 dark:text-green-400'
            : 'text-gray-400 dark:text-gray-500'
        }`}>
          {selectedTopics.length}/{maxSelection} selected
        </span>
      </div>

      {/* Topic grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {topics.map((topic) => {
          const isSelected = selectedTopics.includes(topic.slug)
          const isDisabled = !isSelected && isAtMax

          return (
            <button
              key={topic.slug}
              type="button"
              onClick={() => handleToggle(topic.slug)}
              disabled={isDisabled}
              className={`
                px-3 py-2.5 rounded-lg text-sm font-medium text-left
                transition-all duration-200 border-2
                ${isSelected
                  ? 'bg-amber-100 dark:bg-amber-900/30 border-amber-500 text-amber-800 dark:text-amber-200'
                  : isDisabled
                    ? 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
                    : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-amber-300 dark:hover:border-amber-700 cursor-pointer'
                }
              `}
            >
              <span className="flex items-center justify-between">
                <span>{topic.name}</span>
                {isSelected && (
                  <svg className="w-4 h-4 text-amber-600 dark:text-amber-400 ml-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </span>
              <span className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 block">
                {topic.quote_count} quotes
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
