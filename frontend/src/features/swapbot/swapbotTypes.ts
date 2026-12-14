import type { ModuleTab } from '../../types/skillswap.ts';

export type BotExpression =
  | 'IDLE'
  | 'CURIOUS'
  | 'GREETING'
  | 'GUIDING'
  | 'THINKING'
  | 'SUCCESS'
  | 'CONCERNED';

export interface BotActionLink {
  label: string;
  tab?: ModuleTab;
  openDemoGuide?: boolean;
  startWalkthrough?: boolean;
}

export interface SwapBotMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  action?: BotActionLink;
  suggestions?: string[];
}

export interface WalkthroughStep {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  targetSelector: string;
  fallbackSelector?: string;
  tab: ModuleTab;
  fallbackNote?: string;
}
