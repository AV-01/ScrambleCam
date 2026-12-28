import type {Solve} from '@/types/solve';
import {createContext, type ReactNode} from 'react';

export const SolveAnalysisTabContext = createContext<((solve: Solve) => ReactNode) | null>(null);
