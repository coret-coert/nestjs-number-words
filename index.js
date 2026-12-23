'use strict';

require('reflect-metadata');
const { Module } = require('@nestjs/common');
const { languages, readWords, writeWords } = require('./languages');

const formats = {
  'decimal-comma': /^[+-]?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/u,
  'decimal-point': /^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/u,
};

class NumberConversionError extends Error {
  constructor(message) {
    super(message);
    this.name = 'NumberConversionError';
  }
}

function checkFormat(format) {
  if (!Object.hasOwn(formats, format)) throw new NumberConversionError('Formato de cifras desconocido.');
}

function checkLanguages(selection) {
  const ids = typeof selection === 'string' ? [selection] : selection;
  if (!Array.isArray(ids) || !ids.length || ids.some(id => !Object.hasOwn(languages, id))) {
    throw new NumberConversionError('Indica uno o más idiomas admitidos.');
  }
  return ids;
}

function readDigits(input, format) {
  const normalized = format === 'decimal-comma'
    ? input.replaceAll('.', '').replace(',', '.')
    : input.replaceAll(',', '');
  const [whole, fraction = ''] = normalized.split('.');
  const integer = BigInt(whole);
  const max = BigInt(Number.MAX_SAFE_INTEGER);
  if (integer < -max || integer > max ||
      (integer === max || integer === -max) && /[1-9]/u.test(fraction)) {
    throw new NumberConversionError('La cifra supera el límite seguro.');
  }
  return Number(normalized);
}

class NumberWordsService {
  constructor({ defaultFormat = 'decimal-comma', defaultLanguages } = {}) {
    checkFormat(defaultFormat);
    this.defaultFormat = defaultFormat;
    this.defaultLanguages = defaultLanguages === undefined ? undefined : [...checkLanguages(defaultLanguages)];
  }

  parse(input, { languages: selection = this.defaultLanguages, format } = {}) {
    if (typeof input !== 'string' || !input.trim()) throw new NumberConversionError('Indica un número en cifras o palabras.');
    const text = input.trim();
    if (format !== undefined) checkFormat(format);

    if (/^[+\-\d.,]/u.test(text)) {
      const matches = Object.keys(formats).filter(candidate => formats[candidate].test(text));
      const chosen = format ?? (matches.length === 1 ? matches[0] : this.defaultFormat);
      if (!matches.includes(chosen)) throw new NumberConversionError('Formato de cifras inválido.');
      return readDigits(text, chosen);
    }

    for (const id of checkLanguages(selection)) {
      const value = readWords(text, id);
      if (value !== undefined) return value;
    }
    throw new NumberConversionError('La entrada no es un número admitido en los idiomas indicados.');
  }

  toWords(value, language) {
    checkLanguages([language]);
    if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER) {
      throw new NumberConversionError('El valor debe ser un number finito dentro del rango seguro.');
    }
    return writeWords(value, language);
  }
}

class NumberWordsModule {
  static forRoot(options = {}) {
    return {
      module: NumberWordsModule,
      providers: [{ provide: NumberWordsService, useValue: new NumberWordsService(options) }],
      exports: [NumberWordsService],
    };
  }
}

Module({})(NumberWordsModule);

module.exports = { NumberWordsModule, NumberWordsService, NumberConversionError };

