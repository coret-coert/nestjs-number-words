'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Module } = require('@nestjs/common');
const { NestFactory } = require('@nestjs/core');
const { NumberWordsModule, NumberWordsService, NumberConversionError } = require('.');

const service = new NumberWordsService();
const examples = {
  en: [[984, 'nine hundred eighty-four'], [-12.05, 'minus twelve point zero five'], [1e15, 'one quadrillion']],
  es: [[984, 'novecientos ochenta y cuatro'], [3600481.5, 'tres millones seiscientos mil cuatrocientos ochenta y uno coma cinco'], [1e12, 'un billón']],
  ca: [[21, 'vint-i-u'], [22, 'vint-i-dos'], [235, 'dos-cents trenta-cinc'], [1e12, 'un bilió']],
  eu: [[101, 'ehun eta bat'], [1201, 'mila berrehun eta bat'], [1e15, 'mila bilioi']],
  gl: [[22, 'vinte e dous'], [100, 'cen'], [101, 'cento un'], [227, 'douscentos vinte e sete'], [2.5, 'dous coma cinco'], [1e12, 'un billón']],
};

for (const [language, cases] of Object.entries(examples)) {
  test(language + ' reference cases and round trips', () => {
    for (const [value, words] of cases) {
      assert.equal(service.toWords(value, language), words);
      assert.equal(service.parse(words, { languages: language }), value);
    }
    const boundaries = [0, -0, -12.05, 0.000000034, 5e-324, 1e9, 1e12, 1e15,
      1_001_021_004, 500_321_207, 123_987_654_321_654, Number.MAX_SAFE_INTEGER, -Number.MAX_SAFE_INTEGER];
    for (const value of [...Array.from({ length: 1500 }, (_, n) => n), ...boundaries]) {
      assert.equal(service.parse(service.toWords(value, language), { languages: language }), value);
    }
  });
}

test('complete grouping, two formats and exact range check', () => {
  for (const input of ['3.600.481,5', '3,600,481.5']) assert.equal(service.parse(input), 3600481.5);
  assert.equal(service.parse('984'), 984);
  assert.equal(service.parse('2.595'), 2595);
  assert.equal(new NumberWordsService({ defaultFormat: 'decimal-point' }).parse('2.595'), 2.595);
  assert.equal(service.parse('2.595', { format: 'decimal-point' }), 2.595);
  assert.equal(service.parse('9.007.199.254.740.991'), Number.MAX_SAFE_INTEGER);
  for (const input of ['3.60.481,5', '984 kg', '9.007.199.254.740.992', '-9.007.199.254.740.991,01']) {
    assert.throws(() => service.parse(input), NumberConversionError);
  }
  assert.throws(() => service.toWords(Infinity, 'es'), NumberConversionError);
});

test('tries languages in order and consumes the entire expression', () => {
  assert.equal(service.parse('nine hundred and eighty four', { languages: 'en' }), 984);
  assert.equal(service.parse('one thousand and one', { languages: 'en' }), 1001);
  assert.throws(() => service.parse('one hundred and thousand', { languages: 'en' }), NumberConversionError);
  assert.equal(service.parse('one billion', { languages: ['es', 'en'] }), 1e9);
  assert.equal(service.parse('novecientos ochenta y cuatro', { languages: ['ca', 'es'] }), 984);
  assert.equal(service.parse('doce coma veinticinco', { languages: 'es' }), 12.25);
  assert.equal(service.parse('zero koma hogeita zazpi', { languages: 'eu' }), 0.27);
  assert.equal(service.parse('doce coma cero veinticinco', { languages: 'es' }), 12.025);
  for (const input of ['dos manzanas', 'tres cuatro', 'uno mil', 'dos cien', 'dos millones basura']) {
    assert.throws(() => service.parse(input, { languages: ['ca', 'es'] }), NumberConversionError);
  }
});

test('exports a configured injectable service from a NestJS module', async () => {
  class Consumer {
    constructor(numbers) { this.numbers = numbers; }
  }
  class AppModule {}
  Module({
    imports: [NumberWordsModule.forRoot({ defaultFormat: 'decimal-point', defaultLanguages: ['ca', 'es'] })],
    providers: [{ provide: Consumer, useFactory: numbers => new Consumer(numbers), inject: [NumberWordsService] }],
  })(AppModule);
  const app = await NestFactory.createApplicationContext(AppModule, { logger: false, abortOnError: false });
  try {
    const { numbers } = app.get(Consumer);
    assert.equal(numbers.parse('2.595'), 2.595);
    assert.equal(numbers.parse('novecientos ochenta y cuatro'), 984);
    assert.equal(numbers.toWords(22, 'ca'), 'vint-i-dos');
  } finally {
    await app.close();
  }
});



