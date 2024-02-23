import { useEffect, useState } from "react";

/**
 * `value`, once it has stopped changing for `delay` ms: searches wait until
 * the user stops typing.
 * @template T
 * @param {T} value
 * @param {number} [delay]
 * @returns {T}
 */
const useDebounced = (value, delay = 300) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
};

export default useDebounced;
