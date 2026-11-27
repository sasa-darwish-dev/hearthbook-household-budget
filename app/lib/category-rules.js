import { getState } from '../store.js';

// First matching keyword wins; the same rule is used for manual and CSV entries.
export function ruledCategory(merchant, fallback) {
  return getState().rules?.find(rule => merchant.toLowerCase().includes(rule.keyword.toLowerCase()))?.category || fallback;
}
