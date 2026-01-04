import { useEffect } from "react";

/**
 * Hook to detect clicks outside of a referenced element
 * @param {React.RefObject} ref - Reference to the element to detect clicks outside of
 * @param {Function} handler - Callback function to execute when clicking outside
 * @param {boolean} enabled - Whether the hook is active (default: true)
 */
export function useClickOutside(ref, handler, enabled = true) {
  useEffect(() => {
    if (!enabled) return;

    const handleClickOutside = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        handler(event);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [ref, handler, enabled]);
}
