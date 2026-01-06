import { useState, useEffect, useCallback } from "react";
import { devError } from "@/lib/utils";

/**
 * Hook to fetch and track user's liked quote IDs
 * @param {Object} user - The authenticated user object
 * @param {Object} supabase - The Supabase client instance
 * @returns {Object} - { userLikedQuoteIds: Set, fetchUserLikes: Function, isLoading: boolean }
 */
export function useFetchUserLikes(user, supabase) {
  const [userLikedQuoteIds, setUserLikedQuoteIds] = useState(new Set());
  const [isLoading, setIsLoading] = useState(false);

  const fetchUserLikes = useCallback(async () => {
    if (!user || !supabase) return;

    setIsLoading(true);
    try {
      const { data: likes } = await supabase
        .from("user_likes")
        .select("quote_id")
        .eq("user_id", user.id);

      if (likes) {
        setUserLikedQuoteIds(new Set(likes.map((l) => l.quote_id)));
      }
    } catch (error) {
      devError("Error fetching user likes:", error);
    } finally {
      setIsLoading(false);
    }
  }, [user, supabase]);

  // Fetch user's likes when user changes
  useEffect(() => {
    fetchUserLikes();
  }, [fetchUserLikes]);

  return { userLikedQuoteIds, fetchUserLikes, isLoading };
}
