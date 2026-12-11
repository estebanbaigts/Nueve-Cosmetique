import type { Locale } from '../locales';
import type { Messages } from '../types';
import { en } from './en';
import { fr } from './fr';

export const MESSAGES: Record<Locale, Messages> = { fr, en };
