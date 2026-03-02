const test = require('node:test');
const assert = require('node:assert/strict');
const {
  parseNumber,
  extractConsensusIncome,
  normalizeUrls
} = require('../../src/adapters/beaconchain.adapter');

test('parseNumber handles commas and signs', () => {
  assert.equal(parseNumber('1,234.56'), 1234.56);
  assert.equal(parseNumber('+0.00191'), 0.00191);
  assert.equal(parseNumber('-0.003'), -0.003);
  assert.equal(parseNumber('not-a-number'), null);
});

test('extractConsensusIncome matches common label style', () => {
  const text = 'Validator Stats ... Income 1d +0.00195 ETH ...';
  const out = extractConsensusIncome(text);
  assert.equal(out.value, 0.00195);
  assert.equal(out.matchedBy, 'income-1d-eth');
});

test('extractConsensusIncome handles pipe layout without matching 7d', () => {
  const text = 'Income 1d | 7d | 31d +0.00197 | +0.01340 | +0.05965';
  const out = extractConsensusIncome(text);
  assert.equal(out.value, 0.00197);
  assert.equal(out.matchedBy, 'income-1d-pipe-layout');
});

test('extractConsensusIncome matches consensus income variants', () => {
  const text1 = '24h consensus income: +0.00201';
  const out1 = extractConsensusIncome(text1);
  assert.equal(out1.value, 0.00201);

  const text2 = 'consensus income (1d) -0.00011';
  const out2 = extractConsensusIncome(text2);
  assert.equal(out2.value, -0.00011);
});

test('normalizeUrls only keeps beacon validator urls and deduplicates', () => {
  const urls = normalizeUrls([
    ' https://beaconcha.in/validator/0xabc ',
    'https://beaconcha.in/validator/0xabc',
    'https://example.com/validator/0xabc',
    ''
  ]);
  assert.deepEqual(urls, ['https://beaconcha.in/validator/0xabc']);
});
