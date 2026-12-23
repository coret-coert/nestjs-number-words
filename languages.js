'use strict';

const split = text => text.split(' ');
const million = 1_000_000;
const billion = 1_000_000_000_000;

const languages = {
  en: {
    small: split('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'),
    tens: split('_ _ twenty thirty forty fifty sixty seventy eighty ninety'),
    minus: 'minus', decimal: 'point',
    scales: [[1e15, 'quadrillion'], [1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1000, 'thousand']],
  },
  es: {
    small: split('cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'),
    tens: split('_ _ veinte treinta cuarenta cincuenta sesenta setenta ochenta noventa'),
    hundreds: split('_ ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos'),
    minus: 'menos', decimal: 'coma',
    scales: [[billion, 'billón', 'billones'], [million, 'millón', 'millones'], [1000, 'mil']],
  },
  ca: {
    small: split('zero un dos tres quatre cinc sis set vuit nou deu onze dotze tretze catorze quinze setze disset divuit dinou'),
    tens: split('_ _ vint trenta quaranta cinquanta seixanta setanta vuitanta noranta'),
    hundreds: split('_ cent dos-cents tres-cents quatre-cents cinc-cents sis-cents set-cents vuit-cents nou-cents'),
    minus: 'menys', decimal: 'coma',
    scales: [[billion, 'bilió', 'bilions'], [million, 'milió', 'milions'], [1000, 'mil']],
  },
  gl: {
    small: split('cero un dous tres catro cinco seis sete oito nove dez once doce trece catorce quince dezaseis dezasete dezaoito dezanove'),
    tens: split('_ _ vinte trinta corenta cincuenta sesenta setenta oitenta noventa'),
    hundreds: split('_ cento douscentos trescentos catrocentos cincocentos seiscentos setecentos oitocentos novecentos'),
    minus: 'menos', decimal: 'coma',
    scales: [[billion, 'billón', 'billóns'], [million, 'millón', 'millóns'], [1000, 'mil']],
  },
  eu: {
    small: split('zero bat bi hiru lau bost sei zazpi zortzi bederatzi hamar hamaika hamabi hamahiru hamalau hamabost hamasei hamazazpi hemezortzi hemeretzi'),
    twenties: split('_ hogei berrogei hirurogei laurogei'),
    hundreds: split('_ ehun berrehun hirurehun laurehun bostehun seiehun zazpiehun zortziehun bederatziehun'),
    minus: 'minus', decimal: 'koma',
    scales: [[billion, 'bilioi'], [million, 'milioi'], [1000, 'mila']],
  },
};

function underHundred(n, id, d) {
  if (n < d.small.length) return d.small[n];
  if (id === 'eu') {
    const base = d.twenties[Math.floor(n / 20)];
    return n % 20 ? base.slice(0, -1) + 'ita ' + d.small[n % 20] : base;
  }
  const tens = d.tens[Math.floor(n / 10)];
  const unit = n % 10;
  if (!unit) return tens;
  const join = { en: '-', es: ' y ', ca: n < 30 ? '-i-' : '-', gl: ' e ' }[id];
  return tens + join + d.small[unit];
}

function underThousand(n, id, d) {
  if (n < 100) return underHundred(n, id, d);
  const quotient = Math.floor(n / 100);
  const rest = n % 100;
  if (id === 'es' && n === 100) return 'cien';
  if (id === 'gl' && n === 100) return 'cen';
  const base = id === 'en' ? d.small[quotient] + ' hundred' : d.hundreds[quotient];
  return rest ? base + (id === 'eu' ? ' eta ' : ' ') + underHundred(rest, id, d) : base;
}

function apocopate(text, id) {
  return id === 'es' ? text.replace(/veintiuno$/u, 'veintiún').replace(/\buno$/u, 'un') : text;
}

function render(n, id, d = languages[id]) {
  if (n < 1000) return underThousand(n, id, d);
  const [scale, singular, plural] = d.scales.find(([value]) => n >= value);
  const count = Math.floor(n / scale);
  const rest = n % scale;
  let head;
  if (scale === 1000 && count === 1 && id !== 'en') head = singular;
  else if (count === 1 && id === 'eu') head = singular + ' bat';
  else {
    let coefficient = apocopate(render(count, id, d), id);
    if (count === 1000 && plural && scale === million) coefficient = 'mil';
    head = coefficient + ' ' + (count > 1 && plural ? plural : singular);
  }
  if (!rest) return head;
  const join = id === 'eu' && (rest < 100 || rest % 100 === 0 && rest < 1000 || rest % 1000 === 0)
    ? ' eta ' : ' ';
  return head + join + render(rest, id, d);
}

function normalize(text) {
  return text.toLowerCase().normalize('NFC').trim().replace(/\s+/gu, ' ');
}

for (const [id, d] of Object.entries(languages)) {
  d.base = new Map(Array.from({ length: 1000 }, (_, n) => [underThousand(n, id, d), n]));
}

function readCandidate(text, id, d, maximumScale = Infinity) {
  if (d.base.has(text)) return d.base.get(text);
  for (const [scale, singular, plural] of d.scales) {
    if (scale >= maximumScale) continue;
    const tokens = text.split(' ');
    const at = tokens.findIndex(token => token === singular || token === plural);
    if (at === -1) continue;

    let prefix = tokens.slice(0, at).join(' ');
    let suffix = tokens.slice(at + 1);
    let count;
    if (!prefix && id === 'eu' && scale > 1000 && suffix[0] === 'bat') {
      count = 1;
      suffix = suffix.slice(1);
    } else if (!prefix && scale === 1000 && id !== 'en') {
      count = 1;
    } else {
      if (id === 'es') prefix = prefix.replace(/veintiún$/u, 'veintiuno').replace(/\bun$/u, 'uno');
      count = readCandidate(prefix, id, d, scale);
    }
    if (suffix[0] === 'eta' && id === 'eu') suffix = suffix.slice(1);
    const rest = suffix.length ? readCandidate(suffix.join(' '), id, d, scale) : 0;
    if (count > 0 && rest >= 0 && rest < scale) return count * scale + rest;
    return undefined;
  }
}

function normalizeEnglishInteger(text, d) {
  const withHyphens = text.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety) (one|two|three|four|five|six|seven|eight|nine)\b/gu, '$1-$2');
  const withoutHundredAnd = withHyphens.replace(/\bhundred and (?=(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b)/gu, 'hundred ');
  const suffix = /\b(thousand|million|billion|trillion|quadrillion) and ([a-z]+(?:-[a-z]+)?)$/u;
  return withoutHundredAnd.replace(suffix, (match, scale, unit) => {
    const value = d.base.get(unit);
    return value > 0 && value < 100 ? scale + ' ' + unit : match;
  });
}

function readInteger(text, id, d) {
  if (id === 'en') text = normalizeEnglishInteger(text, d);
  if (id === 'ca') text = text.replace(/\bu$/u, 'un');
  const n = readCandidate(text, id, d);
  if (!Number.isSafeInteger(n)) return undefined;
  return render(n, id, d) === text ? n : undefined;
}

function readWords(input, id) {
  const d = languages[id];
  let text = normalize(input);
  const negative = text.startsWith(d.minus + ' ');
  if (negative) text = text.slice(d.minus.length + 1);
  const parts = text.split(' ' + d.decimal + ' ');
  if (parts.length > 2) return undefined;
  const integer = readInteger(parts[0], id, d);
  if (integer === undefined) return undefined;
  let fraction = '';
  if (parts.length === 2) {
    const words = parts[1].split(' ');
    const digits = words.map(word => id === 'ca' && word === 'u' ? 1 : d.small.slice(0, 10).indexOf(word));
    if (digits.every(digit => digit >= 0)) fraction = digits.join('');
    else {
      while (words[0] === d.small[0]) {
        fraction += '0';
        words.shift();
      }
      const grouped = readInteger(words.join(' '), id, d);
      if (grouped === undefined) return undefined;
      fraction += String(grouped);
    }
  }
  if (integer === Number.MAX_SAFE_INTEGER && /[1-9]/u.test(fraction)) return undefined;
  const magnitude = Number(fraction ? integer + '.' + fraction : integer);
  return negative ? -magnitude : magnitude;
}

function writeWords(value, id) {
  const d = languages[id];
  const [mantissa, exponent] = Math.abs(value).toString().split('e-');
  const [whole, fractional = ''] = mantissa.split('.');
  const fraction = exponent ? '0'.repeat(Number(exponent) - 1) + whole + fractional : fractional;
  const integer = exponent ? 0 : Number(whole);
  const cardinal = render(integer, id);
  const words = id === 'ca' ? cardinal.replace(/\bun$/u, 'u') : cardinal;
  const decimals = fraction ? ' ' + d.decimal + ' ' + [...fraction].map(digit => id === 'ca' && digit === '1' ? 'u' : d.small[Number(digit)]).join(' ') : '';
  return (value < 0 || Object.is(value, -0) ? d.minus + ' ' : '') + words + decimals;
}

module.exports = { languages, readWords, writeWords };



