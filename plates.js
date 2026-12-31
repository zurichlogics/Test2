// World number plates: which country, which region, and how the number is written.
// Order of the 66 countries the plate model tells apart (last: unknown).
const REGIONS = 'AL AD AR AM AU AT AZ BH BY BE BA BR BG KH CA HR CY CZ DK EE FI FR GE DE GI GR GG HU IS ID IE IL IT LV LI LT LU MY MT MX MD MC ME NL NZ MK NO PL PT QA RO SM RS SG SK SI ES SE CH TH TR US UA GB VN ??'.split(' ');
// Every country and territory, for names and for correcting a plate by hand.
const WORLD = 'AF AX AL DZ AS AD AO AI AG AR AM AW AU AT AZ BS BH BD BB BY BE BZ BJ BM BT BO BQ BA BW BR IO VG BN BG BF BI KH CM CA CV KY CF TD CL CN CX CC CO KM CG CD CK CR CI HR CU CW CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FK FO FJ FI FR GF PF GA GM GE DE GH GI GR GL GD GP GU GT GG GN GW GY HT HN HK HU IS IN ID IR IQ IE IM IL IT JM JP JE JO KZ KE KI XK KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU YT MX FM MD MC MN ME MS MA MZ MM NA NR NP NL NC NZ NI NE NG NU NF KP MK MP NO OM PK PW PS PA PG PY PE PH PN PL PT PR QA RE RO RU RW BL SH KN LC MF PM VC WS SM ST SA SN RS SC SL SG SX SK SI SB SO ZA KR SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TK TO TT TN TR TM TC TV UG UA AE GB US UY VI UZ VU VA VE VN WF YE ZM ZW'.split(' ');
const intl = (() => { try { return new Intl.DisplayNames(['en'], { type: 'region' }); } catch { return { of: c => c }; } })();
const country = c => c ? intl.of(c) : '';
const flag = c => /^[A-Z]{2}$/.test(c || '') ? String.fromCodePoint(...[...c].map(x => 127397 + x.charCodeAt(0))) : '';

// [country-region, name, other wording on that plate]
const PARTS = [
  ['US-AL', 'Alabama', ['Heart of Dixie', 'Sweet Home Alabama']],
  ['US-AK', 'Alaska', ['The Last Frontier']],
  ['US-AZ', 'Arizona', ['Grand Canyon State']],
  ['US-AR', 'Arkansas', ['The Natural State']],
  ['US-CA', 'California', ['dmv.ca.gov']],
  ['US-CO', 'Colorado', []],
  ['US-CT', 'Connecticut', ['Constitution State']],
  ['US-DE', 'Delaware', ['The First State']],
  ['US-DC', 'Washington, D.C.', ['Washington DC', 'District of Columbia', 'Taxation without representation', 'End taxation without representation']],
  ['US-FL', 'Florida', ['Sunshine State', 'MyFlorida.com']],
  ['US-GA', 'Georgia', ['Peach State']],
  ['US-HI', 'Hawaii', ['Aloha State']],
  ['US-ID', 'Idaho', ['Scenic Idaho', 'Famous Potatoes']],
  ['US-IL', 'Illinois', ['Land of Lincoln']],
  ['US-IN', 'Indiana', []],
  ['US-IA', 'Iowa', []],
  ['US-KS', 'Kansas', []],
  ['US-KY', 'Kentucky', ['Bluegrass State', 'Unbridled Spirit']],
  ['US-LA', 'Louisiana', ["Sportsman's Paradise", 'Pelican State']],
  ['US-ME', 'Maine', ['Vacationland']],
  ['US-MD', 'Maryland', []],
  ['US-MA', 'Massachusetts', ['The Spirit of America']],
  ['US-MI', 'Michigan', ['Pure Michigan', 'Great Lakes', 'Water-Winter Wonderland']],
  ['US-MN', 'Minnesota', ['10,000 lakes', 'Explore Minnesota']],
  ['US-MS', 'Mississippi', ["Birthplace of America's Music", 'Hospitality State']],
  ['US-MO', 'Missouri', ['Show-Me State']],
  ['US-MT', 'Montana', ['Treasure State', 'Big Sky Country']],
  ['US-NE', 'Nebraska', []],
  ['US-NV', 'Nevada', ['The Silver State', 'Home Means Nevada']],
  ['US-NH', 'New Hampshire', ['Live Free or Die']],
  ['US-NJ', 'New Jersey', ['Garden State']],
  ['US-NM', 'New Mexico', ['Land of Enchantment', 'Chile Capital of the World']],
  ['US-NY', 'New York', ['Empire State', 'Excelsior']],
  ['US-NC', 'North Carolina', ['First in Flight', 'First in Freedom']],
  ['US-ND', 'North Dakota', ['Peace Garden State']],
  ['US-OH', 'Ohio', ['Birthplace of Aviation']],
  ['US-OK', 'Oklahoma', ['Native America', 'Explore Oklahoma']],
  ['US-OR', 'Oregon', []],
  ['US-PA', 'Pennsylvania', ['Keystone State', 'visitPA.com']],
  ['US-RI', 'Rhode Island', ['Ocean State']],
  ['US-SC', 'South Carolina', ['While I breathe I hope', 'Smiling Faces Beautiful Places']],
  ['US-SD', 'South Dakota', ['Great Faces Great Places']],
  ['US-TN', 'Tennessee', ['Volunteer State', 'tnvacation.com']],
  ['US-TX', 'Texas', ['Lone Star State', 'The Lone Star State']],
  ['US-UT', 'Utah', ['Greatest Snow on Earth', 'Life Elevated']],
  ['US-VT', 'Vermont', ['Green Mountain State']],
  ['US-VA', 'Virginia', ['Virginia is for lovers']],
  ['US-WA', 'Washington', ['Evergreen State']],
  ['US-WV', 'West Virginia', ['Wild Wonderful']],
  ['US-WI', 'Wisconsin', ["America's Dairyland"]],
  ['US-WY', 'Wyoming', []],
  ['US-PR', 'Puerto Rico', ['Isla del Encanto']],
  ['US-GU', 'Guam', ['Hafa Adai', 'Tano Y Chamorro']],
  ['US-VI', 'U.S. Virgin Islands', ['Virgin Islands']],
  ['US-AS', 'American Samoa', ['Motu O Fiafiaga']],
  ['US-MP', 'Northern Mariana Islands', ['CNMI', 'Hafa Adai Saipan']],
  ['CA-ON', 'Ontario', ['Yours to discover']], ['CA-QC', 'Québec', ['Quebec', 'Je me souviens']], ['CA-BC', 'British Columbia', ['Beautiful British Columbia']],
  ['CA-AB', 'Alberta', ['Wild Rose Country']], ['CA-MB', 'Manitoba', ['Friendly Manitoba']], ['CA-SK', 'Saskatchewan', ['Land of living skies']],
  ['CA-NS', 'Nova Scotia', ["Canada's Ocean Playground"]], ['CA-NB', 'New Brunswick', ['Nouveau-Brunswick']], ['CA-NL', 'Newfoundland and Labrador', ['Newfoundland']],
  ['CA-PE', 'Prince Edward Island', ['Birthplace of Confederation']], ['CA-YT', 'Yukon', ['The Klondike']], ['CA-NT', 'Northwest Territories', []], ['CA-NU', 'Nunavut', []],
  ['AU-NSW', 'New South Wales', ['NSW The First State']], ['AU-VIC', 'Victoria', ['The Education State', 'Stay alert stay alive', 'The place to be']], ['AU-QLD', 'Queensland', []],
  ['AU-WA', 'Western Australia', []], ['AU-SA', 'South Australia', []], ['AU-TAS', 'Tasmania', ['Explore the possibilities']], ['AU-ACT', 'Canberra', ['The Nations Capital']], ['AU-NT', 'Northern Territory', ['Outback Australia']],
  ['AE-DU', 'Dubai', []], ['AE-AZ', 'Abu Dhabi', []], ['AE-SH', 'Sharjah', []], ['AE-AJ', 'Ajman', []], ['AE-FU', 'Fujairah', []], ['AE-RK', 'Ras Al Khaimah', []],
];
const PART_NAME = Object.fromEntries(PARTS.map(p => [p[0], p[1]]));
// Country names and oval codes printed on plates.
const NAMED = { SA: ['KSA'], AE: ['UAE'], OM: ['Oman'], KW: ['Kuwait'], BH: ['Bahrain'], QA: ['Qatar'], JO: ['Jordan'], LB: ['Liban'], EG: ['Egypt'], IN: ['IND'], RU: ['RUS'], BR: ['Brasil'], AR: ['Republica Argentina', 'Argentina'], UY: ['Uruguay'], PY: ['Paraguay'], CL: ['Chile'], PE: ['Peru'], EC: ['Ecuador'], BO: ['Bolivia'], CO: ['Colombia'], VE: ['Venezuela', 'Republica Bolivariana de Venezuela'], CR: ['Costa Rica', 'Centroamerica Costa Rica'], GT: ['Guatemala'], SV: ['El Salvador'], HN: ['Honduras'], NI: ['Nicaragua'], PA: ['Panama'], DO: ['Republica Dominicana'], CU: ['Cuba'], JM: ['Jamaica', 'The land we love'], PH: ['Pilipinas'], NG: ['Nigeria', 'Centre of Excellence', 'Federal Republic of Nigeria'], NA: ['Namibia'], ZW: ['Zimbabwe'], MZ: ['Mocambique'], KH: ['Cambodia'], IL: ['Israel'], MX: ['Mexico'], FJ: ['Fiji'], PG: ['Papua New Guinea'], WS: ['Samoa'], ET: ['Ethiopia'], GY: ['Guyana'], HT: ['Haiti'], KZ: ['KAZ'] };

// Letters readers mix up fall together, so "Califomia" still matches.
const fold = s => s.normalize('NFD').toUpperCase().replace(/0/g, 'O').replace(/[1|!]/g, 'I').replace(/5/g, 'S').replace(/8/g, 'B').replace(/[^A-Z]/g, '').replace(/RN/g, 'M');
const ALIASES = [...PARTS.flatMap(([c, n, m]) => [n, ...m].map(a => [c, fold(a)])), ...Object.entries(NAMED).flatMap(([c, m]) => m.map(a => [c, fold(a)]))].filter(a => a[1].length > 2);
function nearest(text, word) { // fewest edits that turn some part of text into word
  let prev = new Array(text.length + 1).fill(0);
  for (let i = 1; i <= word.length; i++) { const row = [i]; for (let j = 1; j <= text.length; j++) row[j] = Math.min(prev[j - 1] + (word[i - 1] === text[j - 1] ? 0 : 1), prev[j] + 1, row[j - 1] + 1); prev = row; }
  return Math.min(...prev);
}
// lettering around the number -> { 'US-NY': score, ... }
function wordVotes(lines, number) {
  const n = fold(number || ''), best = {};
  const rest = lines.map(l => ({ ...l, f: fold(l.text) })).filter(l => l.f && !(n.length > 2 && l.h > .25 && nearest(l.f, n) <= n.length * .45));
  const sorted = [...rest].sort((a, b) => Math.abs(a.y - b.y) > .12 ? a.y - b.y : a.x - b.x), texts = rest.map(l => [l.f, 0]);
  if (sorted.length > 1) texts.push([sorted.map(l => l.f).join(''), .08]);
  for (const [t, extra] of texts) for (const [code, a] of ALIASES) {
    const L = a.length; if (t.length < L * .6 || (L < 5 && t.length > L + 1)) continue;
    const sim = 1 - nearest(t, a) / L; if (L <= 6 && sim < 1 && t.length > L + 3) continue;
    if (sim < (L <= 4 ? 1 : L === 5 ? .8 : L <= 8 ? .74 : .68) + extra) continue;
    best[code] = Math.max(best[code] || 0, sim * (1 + L * .015));
  }
  return best;
}

// Serials that belong to one country only. These win over a weak country reading.
const CY = '[ABEKMHOPCTYX]';
const ONLY = [
  ['IN', /^(AN|AP|AR|AS|BR|CG|CH|DD|DL|DN|GA|GJ|HP|HR|JH|JK|KA|KL|LA|LD|MH|ML|MN|MP|MZ|NL|OD|OR|PB|PY|RJ|SK|TN|TR|TS|TG|UK|UP|WB)\d{1,2}[A-Z]{1,3}\d{4}$/], ['IN', /^\d{2}BH\d{4}[A-Z]{1,2}$/],
  ['RU', new RegExp(`^${CY}\\d{3}${CY}{2}\\d{2,3}$`)], ['KZ', /^\d{3}[A-Z]{3}(0[1-9]|1\d|20)$/], ['UZ', /^\d{2}[A-Z]\d{3}[A-Z]{2}$/], ['UZ', /^\d{5}[A-Z]{3}$/], ['KG', /^\d{2}KG\d{3}[A-Z]{2,3}$/], ['TJ', /^\d{4}[A-Z]{2}0\d$/],
  ['ZA', /^[A-Z]{2}\d{2}[A-Z]{2}GP$/], ['ZA', /^[A-Z]{3}\d{3}(GP|MP|NW|L|EC|FS|NC|ZN)$/], ['KE', /^K[A-Z]{2}\d{3}[A-Z]$/], ['UG', /^U[A-Z]{2}\d{3}[A-Z]$/], ['RW', /^R[A-Z]{2}\d{3}[A-Z]$/], ['TZ', /^T\d{3}[A-Z]{3}$/],
  ['MZ', /^[A-Z]{3}\d{3}(MP|MC|GZ|IB|SF|MN|TT|ZB|NP|CD)$/], ['NG', /^[A-Z]{3}\d{3}[A-Z]{2}$/], ['BW', /^B\d{3}[A-Z]{3}$/], ['CM', /^(AD|CE|EN|ES|LT|NO|NW|OU|SU|SW)\d{3}[A-Z]{2}$/],
  ['PE', /^[A-Z]\d[A-Z]\d{3}$/], ['GT', /^P\d{3}[A-Z]{3}$/], ['CL', /^[BCDFGHJKLPRSTVWXYZ]{4}\d{2}$/], ['DO', /^[AGLXS]\d{6}$/],
];
// Serials several countries share: offered as possibilities, never stated.
const SHARED = [[/^[A-Z]{3}\d{4}$/, 'PH TW EC UY ZW LK PK ZM'], [/^[A-Z]{3}\d{3}$/, 'CO PK BO CR PA'], [/^[A-Z]{2}\d{3}[A-Z]{2}$/, 'VE SN PF NC'], [/^\d{4}[A-Z]{3}$/, 'BO SA KR'], [/^\d{1,4}[A-Z]{3}$/, 'SA'], [/^[A-Z]{2}\d{1,4}$/, 'HK MO BN'], [/^[A-Z]\d{1,5}$/, 'AE LB'], [/^\d{4}[A-Z]{2}$/, 'OM'], [/^\d{6,11}$/, 'DZ MA TN IQ KW JO']];
// What standard plates look like where the model knows the country. Anything not listed is accepted.
const SHAPE = { CH: /^(AG|AI|AR|BE|BL|BS|FR|GE|GL|GR|JU|LU|NE|NW|OW|SG|SH|SO|SZ|TG|TI|UR|VD|VS|ZG|ZH)\d{1,6}$/, FR: /^([A-Z]{2}\d{3}[A-Z]{2}|\d{2,4}[A-Z]{2,3}\d{2})$/, IT: /^[A-Z]{2}\d{3}[A-Z\d]{2}$/, ES: /^(\d{4}[A-Z]{3}|[A-Z]{1,2}\d{4}[A-Z]{1,2})$/, DE: /^[A-ZÄÖÜ]{2,5}\d{1,4}[EH]?$/, BR: /^[A-Z]{3}\d[A-Z\d]\d{2}$/, UA: /^[A-Z]{2}\d{4}[A-Z]{2}$/, TR: /^\d{2}[A-Z]{1,3}\d{2,5}$/, SK: /^[A-Z]{2}\d{3}[A-Z]{2}$/, LI: /^FL\d{1,5}$/ };
const CANTON = { AG: 'Aargau', AI: 'Appenzell Innerrhoden', AR: 'Appenzell Ausserrhoden', BE: 'Bern', BL: 'Basel-Landschaft', BS: 'Basel-Stadt', FR: 'Fribourg', GE: 'Geneva', GL: 'Glarus', GR: 'Graubünden', JU: 'Jura', LU: 'Lucerne', NE: 'Neuchâtel', NW: 'Nidwalden', OW: 'Obwalden', SG: 'St. Gallen', SH: 'Schaffhausen', SO: 'Solothurn', SZ: 'Schwyz', TG: 'Thurgau', TI: 'Ticino', UR: 'Uri', VD: 'Vaud', VS: 'Valais', ZG: 'Zug', ZH: 'Zurich' };
const CHINA = '京津冀晋蒙辽吉黑沪苏浙皖闽赣鲁豫鄂湘粤桂琼渝川贵云藏陕甘青宁新', CHINA_NAME = 'Beijing,Tianjin,Hebei,Shanxi,Inner Mongolia,Liaoning,Jilin,Heilongjiang,Shanghai,Jiangsu,Zhejiang,Anhui,Fujian,Jiangxi,Shandong,Henan,Hubei,Hunan,Guangdong,Guangxi,Hainan,Chongqing,Sichuan,Guizhou,Yunnan,Tibet,Shaanxi,Gansu,Qinghai,Ningxia,Xinjiang'.split(',');

const spaced = t => t.replace(/(\d)(?=[A-Z])|([A-Z])(?=\d)/g, '$& ');
function pretty(t, c, lines) {
  if (c === 'GB' && /^[A-Z]{2}\d{2}[A-Z]{3}$/.test(t)) return t.slice(0, 4) + ' ' + t.slice(4);
  if (c === 'CZ' && t.length === 7) return t.slice(0, 3) + ' ' + t.slice(3);
  if (c === 'IN') return t.replace(/^([A-Z]{2})(\d+)([A-Z]+)(\d+)$/, '$1 $2 $3 $4');
  // A gap or seal the text model saw, as in "M-XY 123"
  for (const l of lines || []) if (l.text.replace(/[^A-Z0-9]/g, '') === t && /[^A-Z0-9]/.test(l.text.trim())) return spaced(l.text.trim().replace(/[^A-Z0-9]+/g, ' ')).replace(/ +/g, ' ');
  return ['US', 'CA', 'AU', 'MX', '', undefined].includes(c) ? t : spaced(t);
}

/* Everything known about one plate -> what to show.
   text: number as read. region: average of the model's 66 country scores. words: summed wordVotes. lines: last lettering. */
function place(text, region, words, lines = []) {
  for (const l of lines) { // Chinese plates carry a province sign that the number model does not know
    const t = l.text.replace(/[^A-Z0-9\u4e00-\u9fff]/g, ''), i = CHINA.indexOf(t[0]);
    if (t && i >= 0 && /^.[A-Z][A-Z0-9]{4,6}[港澳学警领挂]?$/.test(t)) return { raw: t, title: t.slice(0, 2) + ' ' + t.slice(2), country: 'CN', part: CHINA_NAME[i], sure: true, maybe: [] };
  }
  const jp = lines.find(l => /^[\u4e00-\u9fff]{1,4} ?\d{2,3}$/.test(l.text.trim()));
  if (jp && /^\d*$/.test(text.replace(/[A-Z]/g, ''))) return { raw: jp.text.trim() + text, title: jp.text.trim() + ' ' + text.slice(-4), country: 'JP', part: '', sure: true, maybe: [], note: 'The hiragana sign is not read.' };
  let k = 0; region.forEach((v, i) => { if (v > region[k]) k = i; });
  const model = REGIONS[k] === '??' ? '' : REGIONS[k], p = region[k], prob = c => { const i = REGIONS.indexOf(c); return i < 0 ? null : region[i]; };
  const w = Object.entries(words).filter(([c]) => { const q = prob(c.slice(0, 2)); return q === null ? p < .98 || !model : q > .15 || p < .6; }).sort((a, b) => b[1] - a[1])[0];
  const only = ONLY.find(([, r]) => r.test(text)), shape = !SHAPE[model] || SHAPE[model].test(text);
  let c = '', part = '', sure = false;
  if (w) { c = w[0].slice(0, 2); part = PART_NAME[w[0]] || ''; sure = true; }
  else if (model && p >= .85 && (shape || !only)) { c = model; sure = true; }
  else if (only) c = only[0];
  else if (model && p >= .45 && shape) c = model;
  if (c === 'CH') part = CANTON[text.slice(0, 2)] || '';
  if (c === 'US' && !part) { const s = /^[1-9][A-Z]{3}\d{3}$/.test(text) ? 'California' : /^[A-Z]{2}\d[A-Z]\d[A-Z]$/.test(text) ? 'Missouri' : ''; if (s) part = 'probably ' + s; }
  const maybe = c ? [] : (SHARED.find(([r]) => r.test(text))?.[1].split(' ') || []);
  return { raw: text, title: pretty(text, c, lines), country: c, part, sure, maybe };
}
const placeName = q => q.country ? country(q.country) + (q.part ? ', ' + q.part : '') + (q.sure ? '' : ' (likely)') : 'Country not recognised';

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
