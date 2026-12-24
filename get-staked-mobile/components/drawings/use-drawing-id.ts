import { useId } from 'react';

/** Clip paths need ids that no other copy of the same drawing on the page uses. */
export function useDrawingId() {
  return useId().replace(/\W/g, '');
}
