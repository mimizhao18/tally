import { createContext, useContext } from 'react';
import type { ThemeName } from '../theme';

export const ThemeCtx = createContext<{ name: ThemeName; setTheme: (t: ThemeName) => void }>({ name: 'pop', setTheme: () => {} });
export const useTheme = () => useContext(ThemeCtx);
