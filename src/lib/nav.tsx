import { createContext, useContext } from 'react';

export type Tab = 'map' | 'list' | 'data' | 'you';

export type Nav = {
  tab: Tab;
  go: (t: Tab) => void;
  /** Open a country's sheet over whatever tab is showing. */
  openCountry: (cc: string, opts?: { askCities?: boolean }) => void;
};

export const NavCtx = createContext<Nav | null>(null);
export const useNav = () => {
  const n = useContext(NavCtx);
  if (!n) throw new Error('useNav outside NavCtx');
  return n;
};
