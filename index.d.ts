import type { DynamicModule } from '@nestjs/common';

export type NumberLanguage = 'en' | 'es' | 'ca' | 'eu' | 'gl';
export type NumberFormat = 'decimal-comma' | 'decimal-point';
export type LanguagePreference = NumberLanguage | readonly NumberLanguage[];

export interface NumberWordsOptions {
  defaultFormat?: NumberFormat;
  defaultLanguages?: LanguagePreference;
}
export interface NumberParseOptions {
  languages?: LanguagePreference;
  format?: NumberFormat;
}

export class NumberConversionError extends Error {}

export class NumberWordsService {
  constructor(options?: NumberWordsOptions);
  parse(input: string, options?: NumberParseOptions): number;
  toWords(value: number, language: NumberLanguage): string;
}

export class NumberWordsModule {
  static forRoot(options?: NumberWordsOptions): DynamicModule;
}

