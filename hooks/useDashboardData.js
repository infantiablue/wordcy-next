import { useState, useEffect, useCallback } from "react";
import { devError } from "@/lib/utils";

/**
 * Helper function to calculate stats from saved quotes data
 * @param {Array} savesData - Array of user saves with quotes
 * @returns {Object} - { books, quotes, publicQuotes }
 */
export function calculateStatsFromSaves(savesData) {
  const uniqueBooks = new Set();
  let publicQuotesCount = 0;

  savesData?.forEach((save) => {
    if (save.quotes?.book_id) {
      uniqueBooks.add(save.quotes.book_id);
    }
    if (save.quotes?.is_public) {
      publicQuotesCount++;
    }
  });

  return {
    books: uniqueBooks.size,
    quotes: savesData?.length || 0,
    publicQuotes: publicQuotesCount,
  };
}

/**
 * Hook to fetch dashboard data including stats, recent quotes, and recent books
 * @param {Object} user - The authenticated user object
 * @param {Object} supabase - The Supabase client instance
 * @returns {Object} - { stats, recentQuotes, recentBooks, isLoading, refetch }
 */
export function useDashboardData(user, supabase) {
  const [stats, setStats] = useState({ books: 0, quotes: 0, publicQuotes: 0 });
  const [recentQuotes, setRecentQuotes] = useState([]);
  const [recentBooks, setRecentBooks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    if (!user || !supabase) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      // Fetch all saved quotes with full data for dashboard display
      const { data: savesData, error } = await supabase
        .from("user_saves")
        .select(`
          id,
          created_at,
          quotes (
            id,
            is_public,
            content,
            book_id,
            books (
              id,
              title,
              author,
              thumbnail_url,
              cover_url
            )
          )
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        devError("Error fetching dashboard data:", error);
        return;
      }

      // Calculate stats using shared function
      setStats(calculateStatsFromSaves(savesData));

      // Get recent quotes (first 4)
      const recentQuotesData =
        savesData?.slice(0, 4).map((save) => ({
          ...save.quotes,
          saved_at: save.created_at,
        })) || [];
      setRecentQuotes(recentQuotesData);

      // Extract unique books for recent books section
      if (savesData && savesData.length > 0) {
        const booksMap = new Map();
        savesData.forEach((save) => {
          if (save.quotes?.books && !booksMap.has(save.quotes.books.id)) {
            booksMap.set(save.quotes.books.id, save.quotes.books);
          }
        });
        setRecentBooks(Array.from(booksMap.values()).slice(0, 6));
      }
    } catch (error) {
      devError("Error fetching dashboard data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [user, supabase]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  return { stats, recentQuotes, recentBooks, isLoading, refetch: fetchDashboardData };
}
