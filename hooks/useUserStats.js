import { useState, useEffect, useCallback } from "react";
import { calculateStatsFromSaves } from "./useDashboardData";
import { devError } from "@/lib/utils";

/**
 * Hook to fetch user statistics (books, quotes, public quotes)
 * Lightweight version for profile page - only fetches minimal data needed for stats
 * @param {Object} user - The authenticated user object
 * @param {Object} supabase - The Supabase client instance
 * @returns {Object} - { stats, isLoading, refetch }
 */
export function useUserStats(user, supabase) {
  const [stats, setStats] = useState({ books: 0, quotes: 0, publicQuotes: 0 });
  const [isLoading, setIsLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    if (!user || !supabase) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      // Fetch only minimal data needed for stats calculation
      const { data: savesData, error } = await supabase
        .from("user_saves")
        .select(`
          quotes (
            book_id,
            is_public
          )
        `)
        .eq("user_id", user.id);

      if (error) {
        devError("Error fetching user stats:", error);
        return;
      }

      // Use shared calculation function
      setStats(calculateStatsFromSaves(savesData));
    } catch (error) {
      devError("Error fetching user stats:", error);
    } finally {
      setIsLoading(false);
    }
  }, [user, supabase]);

  // Fetch stats when user changes
  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  return { stats, isLoading, refetch: fetchStats };
}
