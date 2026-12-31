// Works out the issuing state from the lettering around the number.
// [code, name, other wording found on that state's plates]
const STATES = [
  ['AL', 'Alabama', ['Heart of Dixie', 'Sweet Home Alabama']],
  ['AK', 'Alaska', ['The Last Frontier']],
  ['AZ', 'Arizona', ['Grand Canyon State']],
  ['AR', 'Arkansas', ['The Natural State']],
  ['CA', 'California', ['dmv.ca.gov']],
  ['CO', 'Colorado', []],
  ['CT', 'Connecticut', ['Constitution State']],
  ['DE', 'Delaware', ['The First State']],
  ['DC', 'Washington, D.C.', ['Washington DC', 'District of Columbia', 'Taxation without representation', 'End taxation without representation']],
  ['FL', 'Florida', ['Sunshine State', 'MyFlorida.com']],
  ['GA', 'Georgia', ['Peach State']],
  ['HI', 'Hawaii', ['Aloha State']],
  ['ID', 'Idaho', ['Scenic Idaho', 'Famous Potatoes']],
  ['IL', 'Illinois', ['Land of Lincoln']],
  ['IN', 'Indiana', []],
  ['IA', 'Iowa', []],
  ['KS', 'Kansas', []],
  ['KY', 'Kentucky', ['Bluegrass State', 'Unbridled Spirit']],
  ['LA', 'Louisiana', ["Sportsman's Paradise", 'Pelican State']],
  ['ME', 'Maine', ['Vacationland']],
  ['MD', 'Maryland', []],
  ['MA', 'Massachusetts', ['The Spirit of America']],
  ['MI', 'Michigan', ['Pure Michigan', 'Great Lakes', 'Water-Winter Wonderland']],
  ['MN', 'Minnesota', ['10,000 lakes', 'Explore Minnesota']],
  ['MS', 'Mississippi', ["Birthplace of America's Music", 'Hospitality State']],
  ['MO', 'Missouri', ['Show-Me State']],
  ['MT', 'Montana', ['Treasure State', 'Big Sky Country']],
  ['NE', 'Nebraska', []],
  ['NV', 'Nevada', ['The Silver State', 'Home Means Nevada']],
  ['NH', 'New Hampshire', ['Live Free or Die']],
  ['NJ', 'New Jersey', ['Garden State']],
  ['NM', 'New Mexico', ['Land of Enchantment', 'Chile Capital of the World']],
  ['NY', 'New York', ['Empire State', 'Excelsior']],
  ['NC', 'North Carolina', ['First in Flight', 'First in Freedom']],
  ['ND', 'North Dakota', ['Peace Garden State']],
  ['OH', 'Ohio', ['Birthplace of Aviation']],
  ['OK', 'Oklahoma', ['Native America', 'Explore Oklahoma']],
  ['OR', 'Oregon', []],
  ['PA', 'Pennsylvania', ['Keystone State', 'visitPA.com']],
  ['RI', 'Rhode Island', ['Ocean State']],
  ['SC', 'South Carolina', ['While I breathe I hope', 'Smiling Faces Beautiful Places']],
  ['SD', 'South Dakota', ['Great Faces Great Places']],
  ['TN', 'Tennessee', ['Volunteer State', 'tnvacation.com']],
  ['TX', 'Texas', ['Lone Star State', 'The Lone Star State']],
  ['UT', 'Utah', ['Greatest Snow on Earth', 'Life Elevated']],
  ['VT', 'Vermont', ['Green Mountain State']],
  ['VA', 'Virginia', ['Virginia is for lovers']],
  ['WA', 'Washington', ['Evergreen State']],
  ['WV', 'West Virginia', ['Wild Wonderful']],
  ['WI', 'Wisconsin', ["America's Dairyland"]],
  ['WY', 'Wyoming', []],
  ['PR', 'Puerto Rico', ['Isla del Encanto']],
  ['GU', 'Guam', ['Hafa Adai', 'Tano Y Chamorro']],
  ['VI', 'U.S. Virgin Islands', ['Virgin Islands']],
  ['AS', 'American Samoa', ['Motu O Fiafiaga']],
  ['MP', 'Northern Mariana Islands', ['CNMI', 'Hafa Adai Saipan']],
  ['US', 'U.S. Government', ['US Government', 'For official use only']],
];
const STATE_NAME = Object.fromEntries(STATES.map(s => [s[0], s[1]]));

// Letters that readers mix up fall together, so "Califomia" still matches.
const fold = s => s.toUpperCase().replace(/0/g, 'O').replace(/[1|!]/g, 'I').replace(/5/g, 'S').replace(/8/g, 'B')
  .replace(/[^A-Z]/g, '').replace(/RN/g, 'M');
const ALIASES = STATES.flatMap(([code, name, more]) => [name, ...more].map(a => [code, fold(a)])).filter(a => a[1].length > 3);

// Fewest edits that turn some part of text into word.
function nearest(text, word) {
  let prev = new Array(text.length + 1).fill(0);
  for (let i = 1; i <= word.length; i++) {
    const row = [i];
    for (let j = 1; j <= text.length; j++)
      row[j] = Math.min(prev[j - 1] + (word[i - 1] === text[j - 1] ? 0 : 1), prev[j] + 1, row[j - 1] + 1);
    prev = row;
  }
  return Math.min(...prev);
}

// lines from the lettering model, number as read -> [[code, score], ...] best first
function stateVotes(lines, number) {
  const n = fold(number || ''), best = {};
  const rest = lines.map(l => ({ ...l, f: fold(l.text) }))
    .filter(l => !(n.length > 2 && l.h > .25 && nearest(l.f, n) <= n.length * .45));
  const sorted = [...rest].sort((a, b) => Math.abs(a.y - b.y) > .12 ? a.y - b.y : a.x - b.x);
  const texts = rest.map(l => [l.f, 0]);
  if (sorted.length > 1) texts.push([sorted.map(l => l.f).join(''), .08]);
  for (const [text, extra] of texts) for (const [code, a] of ALIASES) {
    if (text.length < a.length * .6) continue;
    const sim = 1 - nearest(text, a) / a.length;
    if (a.length <= 6 && sim < 1 && text.length > a.length + 3) continue;
    if (sim < (a.length <= 4 ? 1 : a.length === 5 ? .8 : a.length <= 8 ? .74 : .68) + extra) continue;
    const score = sim * (1 + a.length * .015);
    if (score > (best[code] || 0)) best[code] = score;
  }
  return Object.entries(best).sort((a, b) => b[1] - a[1]);
}

// Two serial patterns that only one state uses for ordinary cars.
function stateFromPattern(n) {
  if (/^[1-9][A-Z]{3}\d{3}$/.test(n)) return 'CA';
  if (/^[A-Z]{2}\d[A-Z]\d[A-Z]$/.test(n)) return 'MO';
  return '';
}

const ALPHA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_';
// Summed log-probabilities (10 slots x 37 characters) -> number, confidence, doubtful characters
function decode(sum, frames) {
  let text = '', low = 1; const doubts = [];
  for (let s = 0; s < 10; s++) {
    let z = 0, o = [];
    for (let c = 0; c < 37; c++) { const v = Math.exp(sum[s * 37 + c] / frames); z += v; o.push([v, c]); }
    o.sort((a, b) => b[0] - a[0]);
    const p = o[0][0] / z, ch = ALPHA[o[0][1]];
    if (ch !== '_') text += ch;
    if (p < low) low = p;
    if (p < .9 && ch !== '_') doubts.push({ at: text.length, ch, alt: ALPHA[o[1][1]] });
  }
  return { text, conf: low, doubts };
}
if (typeof module !== 'undefined') module.exports = { stateVotes, stateFromPattern, decode, STATES };
