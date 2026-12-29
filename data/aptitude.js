// Aptitude round: multiple-choice questions for campus placements and screening tests.
// Quantitative and most logical questions are generated, and their answers are calculated, so
// long sessions do not run out. Verbal, family and syllogism questions are hand-written.

const int = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
const from = (rng, list) => list[Math.floor(rng() * list.length)];
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const frac = (a, b) => { const g = gcd(a, b); return b / g === 1 ? String(a / g) : a / g + '/' + b / g; };
const shuffle = (rng, list) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) { const j = int(rng, 0, i); [copy[i], copy[j]] = [copy[j], copy[i]]; }
  return copy;
};
const rupees = n => '₹' + n.toLocaleString('en-IN');
const plain = n => String(n);
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
const days = n => n + ' days';
// Wrong choices sit close to the answer, starting with the common mistakes given by the question.
function near(rng, answer, mistakes, step, show) {
  const wrong = [];
  const add = n => { if (n > 0 && Number.isInteger(n) && n !== answer && !wrong.includes(n) && wrong.length < 3) wrong.push(n); };
  mistakes.forEach(add);
  for (const k of [...shuffle(rng, [1, -1, 2, -2]), 3, 4, 5]) add(answer + k * step);
  return {answer:show(answer), wrong:wrong.map(show)};
}

const quantitative = [
  {topic:'Percentages', make(level, rng) {
    if (level === 1) {
      const p = 5 * int(rng, 1, 15), n = 20 * int(rng, 3, 40), a = p * n / 100;
      return {q:`What is ${p}% of ${n}?`, ...near(rng, a, [a + n / 20, a - n / 20], 4, plain), why:`${p}% of ${n} = ${p} × ${n} ÷ 100 = ${a}.`};
    }
    if (level === 2) {
      const up = 10 * int(rng, 1, 5), down = 10 * int(rng, 1, 5), n = 100 * int(rng, 5, 40), a = n * (100 + up) * (100 - down) / 10000;
      return {q:`A salary of ${rupees(n)} rises by ${up}% and then falls by ${down}%. What is it now?`,
        ...near(rng, a, [n * (100 + up - down) / 100, n], n / 100, rupees), why:`After the rise: ${rupees(n * (100 + up) / 100)}. After the fall, ${100 - down}% of that = ${rupees(a)}. The two changes cannot simply be added.`};
    }
    const p = from(rng, [20, 25, 40, 60]), q = from(rng, [30, 45, 55, 70]), x = 100 * int(rng, 2, 15), diff = Math.abs(q - p) * x / 100;
    return {q:`${Math.max(p, q)}% of a number is ${diff} more than ${Math.min(p, q)}% of it. What is the number?`,
      ...near(rng, x, [diff * 2], 100, plain), why:`The difference is ${Math.abs(q - p)}% of the number. So the number = ${diff} × 100 ÷ ${Math.abs(q - p)} = ${x}.`};
  }},
  {topic:'Profit and loss', make(level, rng) {
    const cost = 100 * int(rng, 2, 30), p = 5 * int(rng, 1, 9), gain = rng() < .5, sell = cost * (gain ? 100 + p : 100 - p) / 100;
    if (level === 1) return {q:`An item bought for ${rupees(cost)} is sold for ${rupees(sell)}. What is the ${gain ? 'profit' : 'loss'} percentage?`,
      ...near(rng, p, [], 5, n => n + '%'), why:`The ${gain ? 'profit' : 'loss'} is ${rupees(Math.abs(sell - cost))}. Divide by the cost price: ${Math.abs(sell - cost)} ÷ ${cost} × 100 = ${p}%.`};
    if (level === 2) return {q:`A trader sells an item for ${rupees(sell)} at a ${gain ? 'profit' : 'loss'} of ${p}%. What was the cost price?`,
      ...near(rng, cost, [Math.round(sell * (gain ? 100 - p : 100 + p) / 100)], 50, rupees), why:`Selling price is ${gain ? 100 + p : 100 - p}% of cost. Cost = ${sell} × 100 ÷ ${gain ? 100 + p : 100 - p} = ${rupees(cost)}.`};
    const up = from(rng, [20, 25, 40, 50, 60]), off = from(rng, [5, 10]), net = (100 + up) * (100 - off) / 100 - 100;
    return {q:`A shop marks goods ${up}% above cost and then gives a ${off}% discount. What is the profit percentage?`,
      answer:net + '%', wrong:[up - off + '%', up + off + '%', up - 2 * off + '%'].map((w, i) => w === net + '%' ? net + 3 + i + '%' : w),
      why:`Take cost as 100. Marked price = ${100 + up}. After ${off}% off it is ${100 + net}. Profit = ${net}%.`};
  }},
  {topic:'Time and work', make(level, rng) {
    const k = int(rng, 1, 6), [x, y, t] = from(rng, [[3, 6, 2], [4, 12, 3], [6, 12, 4], [10, 15, 6], [5, 20, 4], [12, 24, 8], [20, 30, 12], [6, 30, 5]]);
    const a = x * k, b = y * k, both = t * k;
    if (level === 1) return {q:`A can finish a job in ${a} days and B in ${b} days. How long do they take together?`,
      ...near(rng, both, [(a + b) / 2, b - a], 1, days), why:`In one day they do 1/${a} + 1/${b} = 1/${both} of the job, so together they need ${both} days.`};
    if (level === 2) return {q:`A and B together finish a job in ${both} days. A alone needs ${a} days. How long does B need alone?`,
      ...near(rng, b, [a + both, a - both], k + 1, days), why:`B does 1/${both} − 1/${a} = 1/${b} of the job each day, so B needs ${b} days.`};
    const m = 4 * int(rng, 2, 8), d = 3 * int(rng, 2, 8), stop = d / 3, half = m / 2, rest = m * (d - stop) / half;
    return {q:`${m} workers can finish a job in ${d} days. After ${stop} days, half of them leave. How many more days are needed?`,
      ...near(rng, rest, [d - stop, d], 2, days), why:`The job needs ${m} × ${d} = ${m * d} worker-days. ${m * stop} are done, so ${m * (d - stop)} remain. With ${half} workers that takes ${rest} days.`};
  }},
  {topic:'Speed and distance', make(level, rng) {
    if (level === 1) {
      const s = 5 * int(rng, 6, 20), t = int(rng, 2, 7);
      return {q:`A car covers ${s * t} km in ${t} hours. What is its average speed?`, ...near(rng, s, [], 5, n => n + ' km/h'), why:`Speed = distance ÷ time = ${s * t} ÷ ${t} = ${s} km/h.`};
    }
    const m = int(rng, 2, 6), kmh = 18 * m, ms = 5 * m;
    if (level === 2) {
      const t = int(rng, 6, 20), len = ms * t;
      return {q:`A train ${len} m long passes a pole at ${kmh} km/h. How many seconds does it take?`, ...near(rng, t, [Math.round(len / kmh)], 2, n => n + ' seconds'),
        why:`${kmh} km/h = ${kmh} × 5/18 = ${ms} m/s. Time = ${len} ÷ ${ms} = ${t} seconds.`};
    }
    const [a, b, avg] = from(rng, [[40, 60, 48], [30, 60, 40], [20, 30, 24], [60, 90, 72], [30, 70, 42], [40, 120, 60], [45, 90, 60]]);
    const d = a * b / gcd(a, b);
    return {q:`A bus travels ${d} km at ${a} km/h and returns at ${b} km/h. What is its average speed for the whole trip?`,
      ...near(rng, avg, [(a + b) / 2], 3, n => n + ' km/h'), why:`Total distance ${2 * d} km. Total time ${d / a} + ${d / b} = ${d / a + d / b} hours. Average = ${avg} km/h, not the simple average of the two speeds.`};
  }},
  {topic:'Ratio', make(level, rng) {
    const [a, b] = from(rng, [[2, 3], [3, 4], [3, 5], [4, 5], [5, 7], [2, 5], [1, 4]]), k = int(rng, 3, 20) * 10;
    if (level === 1) return {q:`${rupees((a + b) * k)} is shared in the ratio ${a}:${b}. What is the larger share?`, ...near(rng, b * k, [a * k], 10, rupees),
      why:`There are ${a + b} parts of ${rupees(k)} each. The larger share is ${b} parts = ${rupees(b * k)}.`};
    if (level === 2) return {q:`Two people share money in the ratio ${a}:${b}. One gets ${rupees((b - a) * k)} more than the other. What is the total?`, ...near(rng, (a + b) * k, [b * k], 20, rupees),
      why:`The difference is ${b - a} part${b - a > 1 ? 's' : ''}, so one part is ${rupees(k)}. The total is ${a + b} parts = ${rupees((a + b) * k)}.`};
    const w = int(rng, 2, 9), milk = 3 * w, water = w;
    return {q:`A ${milk + water}-litre mixture has milk and water in the ratio 3:1. How much water must be added to make the ratio 1:1?`, ...near(rng, milk - water, [milk, water], 2, n => n + ' litres'),
      why:`Milk is ${milk} litres and water is ${water}. Water must equal milk, so add ${milk} − ${water} = ${milk - water} litres.`};
  }},
  {topic:'Interest', make(level, rng) {
    const p = 1000 * int(rng, 2, 30), r = from(rng, [5, 10, 20]), t = int(rng, 2, 5), si = p * r * t / 100;
    if (level === 1) return {q:`What is the simple interest on ${rupees(p)} at ${r}% a year for ${t} years?`, ...near(rng, si, [p * r / 100], p / 20, rupees), why:`Interest = P × R × T ÷ 100 = ${p} × ${r} × ${t} ÷ 100 = ${rupees(si)}.`};
    if (level === 2) { const ci = p * ((100 + r) ** 2 - 10000) / 10000;
      return {q:`What is the compound interest on ${rupees(p)} at ${r}% a year for 2 years, compounded yearly?`, ...near(rng, ci, [p * r * 2 / 100], p / 100, rupees), why:`Amount = ${p} × (1 + ${r}/100)² = ${rupees(p + ci)}. Subtract the principal: ${rupees(ci)}.`}; }
    const diff = p * r * r / 10000;
    return {q:`The difference between compound and simple interest on a sum for 2 years at ${r}% a year is ${rupees(diff)}. What is the sum?`, ...near(rng, p, [p / 2, p * 2], 1000, rupees),
      why:`For 2 years the difference = P × (R/100)². So P = ${diff} × 10000 ÷ ${r * r} = ${rupees(p)}.`};
  }},
  {topic:'Averages', make(level, rng) {
    const n = int(rng, 4, 11), avg = int(rng, 15, 60);
    if (level === 1) { const list = [0, 1, 2, 3].map(() => int(rng, 10, 50)); list.push(5 - list.reduce((x, y) => x + y, 0) % 5 + 20);
      const total = list.reduce((x, y) => x + y, 0); return {q:`What is the average of ${list.join(', ')}?`, ...near(rng, total / 5, [], 2, plain), why:`The total is ${total}. Divide by 5: ${total / 5}.`}; }
    const rise = int(rng, 1, 3);
    if (level === 2) { const a = avg + rise * (n + 1);
      return {q:`The average of ${n} numbers is ${avg}. After adding one more number the average becomes ${avg + rise}. What number was added?`, ...near(rng, a, [avg + rise, avg + rise * n], 3, plain),
        why:`New total ${(n + 1) * (avg + rise)} minus old total ${n * avg} = ${a}.`}; }
    const out = int(rng, 20, 50), a = out + n * rise;
    return {q:`The average weight of ${n} people rises by ${rise} kg when a person weighing ${out} kg is replaced. What does the new person weigh?`, ...near(rng, a, [out + rise, out + n], 3, x => x + ' kg'),
      why:`The total rises by ${n} × ${rise} = ${n * rise} kg. New person = ${out} + ${n * rise} = ${a} kg.`};
  }},
  {topic:'Ages', make(level, rng) {
    const son = int(rng, 6, 16), times = int(rng, 3, 4), dad = son * times;
    if (level === 1) return {q:`A father is ${times} times as old as his son. Together they are ${son + dad} years old. How old is the son?`, ...near(rng, son, [], 2, n => n + ' years'), why:`${times + 1} equal parts make ${son + dad}, so one part, the son's age, is ${son}.`};
    const later = dad - 2 * son;
    if (level === 2) return {q:`A father is ${dad} and his son is ${son}. In how many years will the father be twice as old as the son?`, ...near(rng, later, [dad - son], 2, n => n + ' years'),
      why:`Solve ${dad} + x = 2(${son} + x). This gives x = ${dad} − ${2 * son} = ${later}.`};
    const x = int(rng, 4, 9), y = int(rng, 3, 8);
    return {q:`The ages of A and B are in the ratio ${x}:${x + 1}. The sum of their ages in ${y} years will be ${(2 * x + 1) * 3 + 2 * y}. How old is A now?`, ...near(rng, 3 * x, [3 * x + 3, 3 * x + y], 2, n => n + ' years'),
      why:`Their ages now add to ${(2 * x + 1) * 3 + 2 * y} − ${2 * y} = ${(2 * x + 1) * 3}. That is ${2 * x + 1} parts of 3 years. A has ${x} parts = ${3 * x}.`};
  }},
  {topic:'Probability', make(level, rng) {
    const r = int(rng, 2, 7), b = int(rng, 2, 7), n = r + b;
    let answer, q, why, pool;
    if (level === 1) { answer = frac(r, n); pool = [frac(b, n), frac(1, n), frac(1, r), frac(r, n + 1), frac(r + 1, n + 2)]; q = `A bag has ${r} red and ${b} blue balls. One is picked at random. What is the probability that it is red?`; why = `There are ${r} red balls out of ${n}, so the probability is ${answer}.`; }
    else if (level === 2) { const s = int(rng, 3, 11), ways = s <= 7 ? s - 1 : 13 - s; answer = frac(ways, 36); pool = [frac(ways + 1, 36), frac(1, s), frac(ways, 12), frac(ways + 2, 36), frac(ways + 3, 36)];
      q = `Two dice are rolled. What is the probability that the total is ${s}?`; why = `${ways} of the 36 equally likely results add to ${s}, so the probability is ${answer}.`; }
    else { answer = frac(r * (r - 1), n * (n - 1)); pool = [frac(r * r, n * n), frac(2, n), frac(r, n), frac(r * b, n * (n - 1)), frac(r - 1, n - 1), frac(1, n)];
      q = `A bag has ${r} red and ${b} blue balls. Two are picked without putting any back. What is the probability that both are red?`; why = `First red: ${r}/${n}. Second red: ${r - 1}/${n - 1}. Multiply: ${answer}.`; }
    return {q, answer, wrong:[...new Set(pool)].filter(x => x !== answer).slice(0, 3), why};
  }},
  {topic:'Number systems', make(level, rng) {
    const g = int(rng, 3, 15), [a, b] = from(rng, [[2, 3], [3, 4], [3, 5], [4, 5], [5, 6], [4, 7]]), x = a * g, y = b * g, lcm = a * b * g;
    if (level === 1) return {q:`What is the highest common factor of ${x} and ${y}?`, ...near(rng, g, [lcm], 1, plain), why:`${x} = ${g} × ${a} and ${y} = ${g} × ${b}. ${a} and ${b} share no factor, so the HCF is ${g}.`};
    if (level === 2) return {q:`Two bells ring every ${x} and ${y} minutes. They ring together now. After how many minutes will they next ring together?`, ...near(rng, lcm, [x * y, x + y], g, n => n + ' minutes'),
      why:`This is the LCM of ${x} and ${y}. ${x} × ${y} ÷ HCF ${g} = ${lcm}.`};
    const base = from(rng, [2, 3, 7, 8]), n = int(rng, 21, 99), cycle = [1, 2, 3, 4].map(i => base ** i % 10), a4 = cycle[(n - 1) % 4];
    return {q:`What is the last digit of ${base} to the power ${n}?`, answer:String(a4), wrong:shuffle(rng, ['0', '1', '2', '3', '4', '6', '7', '8', '9'].filter(d => d !== String(a4))).slice(0, 3),
      why:`The last digits of powers of ${base} repeat: ${cycle.join(', ')}. ${n} leaves remainder ${n % 4} when divided by 4, so the last digit is ${a4}.`};
  }}
];

const WORDS = ['CODE', 'DATA', 'TEAM', 'WORK', 'PLAN', 'GOAL', 'LEAD', 'TEST', 'CLOUD', 'LEARN', 'BUILD', 'SMART', 'BRAIN', 'MONEY', 'TRAIN', 'HOUSE', 'PLANT', 'SHARE', 'POWER', 'MANGO'];
const shift = (word, n) => [...word].map(c => String.fromCharCode((c.charCodeAt(0) - 65 + n + 26) % 26 + 65)).join('');
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TURN = ['north', 'east', 'south', 'west'];

const logical = [
  {topic:'Number series', make(level, rng) {
    const a = int(rng, 2, 20), d = int(rng, 3, 12);
    let list, why;
    if (level === 1) { list = [0, 1, 2, 3, 4].map(i => a + d * i); why = `Each number is ${d} more than the one before.`; }
    else if (level === 2) { const up = int(rng, 1, 4); list = [a]; for (let i = 0; i < 5; i++) list.push(list[i] + d + up * i); why = `The gaps grow by ${up} each time: ${list.slice(1).map((v, i) => v - list[i]).join(', ')}.`; }
    else { const m = int(rng, 2, 3), c = int(rng, 1, 5); list = [int(rng, 2, 6)]; for (let i = 0; i < 4; i++) list.push(list[i] * m + c); why = `Each number is the one before × ${m}, plus ${c}.`; }
    const next = list.pop();
    return {q:`What comes next? ${list.join(', ')}, …`, ...near(rng, next, [2 * list.at(-1) - list.at(-2)], level === 3 ? 4 : 2, plain), why:why + ` The next is ${next}.`};
  }},
  {topic:'Coding and decoding', make(level, rng) {
    const [a, b] = shuffle(rng, WORDS), n = int(rng, 1, level === 1 ? 2 : 5) * (level === 1 || rng() < .5 ? 1 : -1);
    const back = w => [...w].reverse().join(''), code = w => level === 3 ? shift(back(w), n) : shift(w, n);
    const answer = code(b), wrong = [...new Set([shift(b, n + 1), shift(b, n - 1), shift(b, -n), level === 3 ? shift(b, n) : shift(back(b), n), shift(b, n + 2)])].filter(w => w !== answer).slice(0, 3);
    return {q:`In a code, ${a} is written as ${code(a)}. How is ${b} written in the same code?`, answer, wrong,
      why:`${level === 3 ? 'The word is reversed first. Then each' : 'Each'} letter moves ${Math.abs(n)} place${Math.abs(n) > 1 ? 's' : ''} ${n > 0 ? 'forward' : 'back'} in the alphabet, so ${b} becomes ${answer}.`};
  }},
  {topic:'Directions', make(level, rng) {
    const k = int(rng, 1, 6), [x, y, z] = from(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17]]).map(n => n * k), f = int(rng, 0, 3), right = rng() < .5;
    const second = (f + (right ? 1 : 3)) % 4;
    if (level === 1) return {q:`You face ${TURN[f]} and turn ${right ? 'right' : 'left'}, then turn ${right ? 'right' : 'left'} again. Which way do you face now?`,
      answer:TURN[(f + 2) % 4], wrong:TURN.filter((_, i) => i !== (f + 2) % 4), why:`Two turns the same way make a half turn, so you face the opposite of ${TURN[f]}: ${TURN[(f + 2) % 4]}.`};
    const walk = `You walk ${x} m ${TURN[f]}, turn ${right ? 'right' : 'left'} and walk ${y} m.`;
    if (level === 2) return {q:walk + ' How far are you from the start in a straight line?', ...near(rng, z, [x + y, y - x], k, n => n + ' m'), why:`The two walks form a right angle. Distance = √(${x}² + ${y}²) = ${z} m.`};
    const back = (second + (right ? 1 : 3)) % 4, extra = int(rng, 1, 9);
    return {q:`${walk} You turn ${right ? 'right' : 'left'} again and walk ${x + extra} m, then turn ${right ? 'right' : 'left'} and walk ${y} m. Where are you now, compared with the start?`,
      answer:`${extra} m ${TURN[back]}`, wrong:[`${extra} m ${TURN[f]}`, `${extra} m ${TURN[second]}`, `${x + extra} m ${TURN[back]}`], why:`The two ${y} m walks cancel out. You went ${x} m ${TURN[f]} and ${x + extra} m ${TURN[back]}, so you are ${extra} m ${TURN[back]} of the start.`};
  }},
  {topic:'Ranking', make(level, rng) {
    const l = int(rng, 4, 20), r = int(rng, 4, 20);
    if (level === 1) return {q:`In a row, Asha is ${nth(l)} from the left and ${nth(r)} from the right. How many people are in the row?`, ...near(rng, l + r - 1, [l + r, l + r + 1], 1, plain), why:`Add both positions and subtract 1, because Asha is counted twice: ${l} + ${r} − 1 = ${l + r - 1}.`};
    const n = l + r + int(rng, 3, 12), gap = n - l - r;
    if (level === 2) return {q:`In a row of ${n} people, Ravi is ${nth(l)} from the left and Meena is ${nth(r)} from the right. Ravi is to the left of Meena. How many people are between them?`, ...near(rng, gap, [gap + 1, gap - 1], 1, plain),
      why:`${l} people end at Ravi and ${r} begin at Meena. ${n} − ${l} − ${r} = ${gap}.`};
    const move = int(rng, 2, 3);
    return {q:`Kiran is ${nth(l)} from the left in a row. After moving ${move} places to the right, Kiran is ${nth(r)} from the right. How many people are in the row?`, ...near(rng, l + move + r - 1, [l + r - 1, l + r + move], 1, plain),
      why:`Kiran is now ${nth(l + move)} from the left. ${l + move} + ${r} − 1 = ${l + move + r - 1}.`};
  }},
  {topic:'Clocks and calendars', make(level, rng) {
    if (level < 3) { const d = int(rng, 0, 6), n = level === 1 ? int(rng, 8, 40) : int(rng, 60, 400), a = (d + n) % 7;
      return {q:`Today is ${DAYS[d]}. What day will it be after ${n} days?`, answer:DAYS[a], wrong:[1, 6, 2].map(k => DAYS[(a + k) % 7]), why:n % 7 ? `${n} ÷ 7 leaves remainder ${n % 7}. Move ${n % 7} day${n % 7 === 1 ? '' : 's'} on from ${DAYS[d]} to reach ${DAYS[a]}.` : `${n} is an exact number of weeks, so the day stays the same.`}; }
    const h = int(rng, 1, 11), m = 10 * int(rng, 1, 5), raw = Math.abs(30 * h - 5.5 * m), a = Math.min(raw, 360 - raw);
    return {q:`What is the smaller angle between the hands of a clock at ${h}:${m}?`, ...near(rng, a, [Math.abs(30 * h - 6 * m), a + 15], 5, n => n + '°'), why:`The hour hand is at 30 × ${h} + ${m}/2 = ${30 * h + m / 2}°. The minute hand is at 6 × ${m} = ${6 * m}°. The smaller angle is ${a}°.`};
  }}
];

// [level, question, answer, wrong choices, explanation]
const family = [
  [1, 'Your mother’s brother is your…', 'uncle', ['cousin', 'nephew', 'grandfather'], 'A parent’s brother is your uncle.'],
  [1, 'Your father’s mother’s only son is your…', 'father', ['uncle', 'brother', 'grandfather'], 'Your father’s mother has one son, who is your father.'],
  [2, 'Pointing to a man, Rita says, “His mother is the only daughter of my mother.” How is Rita related to the man?', 'Mother', ['Sister', 'Aunt', 'Grandmother'], 'The only daughter of Rita’s mother is Rita. So Rita is the man’s mother.'],
  [2, 'A is B’s sister. B is C’s son. How is C’s father related to A?', 'Grandfather', ['Uncle', 'Father', 'Brother'], 'A and B are both children of C, so C’s father is their grandfather.'],
  [2, 'Arun says, “That boy is the son of my grandfather’s only son.” Arun has no other relatives in this story. How is the boy related to Arun?', 'Brother', ['Cousin', 'Uncle', 'Nephew'], 'Grandfather’s only son is Arun’s father. His son, if not Arun, is Arun’s brother.'],
  [3, 'P is the husband of Q. R is the mother of S and Q. How is R related to P?', 'Mother-in-law', ['Mother', 'Aunt', 'Sister-in-law'], 'R is the mother of Q, who is P’s wife. So R is P’s mother-in-law.'],
  [3, 'X is the brother of Y. Y is the daughter of Z. Z is the only sister of W. How is W related to X, if W is a man?', 'Uncle', ['Father', 'Cousin', 'Brother'], 'Z is the mother of X. W is her brother, so W is X’s uncle.'],
  [3, 'M is the son of N. N’s only sibling, K, is a woman and has a daughter, L. How is L related to M?', 'Cousin', ['Sister', 'Aunt', 'Niece'], 'K is M’s aunt, so her daughter L is M’s cousin.']
];
const NOTHING = 'Neither follows', BOTH = 'Both follow';
const syllogism = [
  [1, 'All roses are flowers. All flowers are plants. Which conclusion follows?', 'All roses are plants', ['All plants are roses', 'No rose is a plant', 'All flowers are roses'], 'Roses are inside flowers, which are inside plants.'],
  [1, 'No cats are dogs. Tom is a cat. Which conclusion follows?', 'Tom is not a dog', ['Tom is a dog', 'All dogs are cats', 'Some cats are dogs'], 'Nothing can be both a cat and a dog, so Tom is not a dog.'],
  [2, 'Some pens are blue. All blue things are bright. Which conclusion follows?', 'Some pens are bright', ['All pens are bright', 'No pen is bright', 'All bright things are pens'], 'The pens that are blue are also bright.'],
  [2, 'All managers are employees. Some employees are engineers. (1) Some managers are engineers. (2) All engineers are managers. Which follows?', NOTHING, ['Only 1 follows', 'Only 2 follows', BOTH], 'The engineers may all be employees who are not managers, so neither is certain.'],
  [2, 'All coders are thinkers. No thinker is lazy. (1) No coder is lazy. (2) Some thinkers are coders. Which follows? Assume there are coders.', BOTH, ['Only 1 follows', 'Only 2 follows', NOTHING], 'Every coder is a thinker, and thinkers are never lazy. Since coders exist, some thinkers are coders.'],
  [3, 'Some apps are games. No game is free. (1) Some apps are not free. (2) No app is free. Which follows?', 'Only 1 follows', ['Only 2 follows', BOTH, NOTHING], 'The apps that are games are not free. Other apps may still be free.'],
  [3, 'If it rains, the match is cancelled. The match was not cancelled. What can you conclude?', 'It did not rain', ['It rained', 'It may have rained', 'The match was delayed'], 'If it had rained, the match would have been cancelled. It was not, so it did not rain.'],
  [3, 'Only members can vote. Priya can vote. What can you conclude?', 'Priya is a member', ['Every member can vote', 'Priya is not a member', 'Nothing can be concluded'], '“Only members can vote” means that anyone who can vote is a member.']
];
const same = (level, word, answer, wrong) => [level, `Choose the word closest in meaning to “${word}”.`, answer, wrong, `“${word}” means ${answer}.`];
const opposite = (level, word, answer, wrong) => [level, `Choose the opposite of “${word}”.`, answer, wrong, `The opposite of “${word}” is “${answer}”.`];
const blank = (level, text, answer, wrong, why) => [level, `Fill in the blank: ${text}`, answer, wrong, why];
const vocabulary = [
  same(1, 'rapid', 'quick', ['weak', 'heavy', 'quiet']), same(1, 'assist', 'help', ['resist', 'attend', 'argue']), same(1, 'accurate', 'exact', ['early', 'angry', 'active']), same(1, 'essential', 'necessary', ['optional', 'expensive', 'simple']),
  same(2, 'concise', 'brief', ['careful', 'complete', 'confusing']), same(2, 'reluctant', 'unwilling', ['relaxed', 'reliable', 'eager']), same(2, 'mitigate', 'lessen', ['copy', 'transfer', 'worsen']), same(2, 'diligent', 'hard-working', ['clever', 'delicate', 'careless']),
  same(3, 'ephemeral', 'short-lived', ['ghostly', 'priceless', 'permanent']), same(3, 'pragmatic', 'practical', ['stubborn', 'idealistic', 'talkative']), same(3, 'ubiquitous', 'found everywhere', ['unique', 'hard to find', 'doubtful']), same(3, 'ameliorate', 'improve', ['destroy', 'criticise', 'delay']),
  opposite(1, 'expand', 'shrink', ['grow', 'extend', 'explain']), opposite(1, 'permanent', 'temporary', ['constant', 'lasting', 'important']), opposite(1, 'arrive', 'depart', ['reach', 'enter', 'remain']),
  opposite(2, 'scarce', 'plentiful', ['rare', 'afraid', 'limited']), opposite(2, 'transparent', 'opaque', ['clear', 'fragile', 'honest']), opposite(2, 'optimistic', 'pessimistic', ['cheerful', 'realistic', 'confident']),
  opposite(3, 'verbose', 'brief', ['wordy', 'loud', 'fluent']), opposite(3, 'benevolent', 'cruel', ['kind', 'wealthy', 'generous']), opposite(3, 'obsolete', 'current', ['outdated', 'absolute', 'broken'])
];
const grammar = [
  blank(1, 'She ___ to the office every day.', 'goes', ['go', 'going', 'gone'], 'A single person in the present simple takes “goes”.'),
  blank(1, 'We have lived here ___ 2015.', 'since', ['for', 'from', 'by'], 'Use “since” with a starting point and “for” with a length of time.'),
  blank(1, 'He is ___ honest person.', 'an', ['a', 'the', 'no article'], '“Honest” starts with a vowel sound because the h is silent.'),
  blank(2, 'Neither of the answers ___ correct.', 'is', ['are', 'were', 'have been'], '“Neither” is singular in formal English.'),
  blank(2, 'If I ___ more time, I would learn French.', 'had', ['have', 'will have', 'would have'], 'An imagined present situation uses the past tense after “if”.'),
  blank(2, 'She is good ___ solving problems.', 'at', ['in', 'on', 'for'], 'The usual phrase is “good at” doing something.'),
  blank(3, 'Hardly had the meeting started ___ the lights went out.', 'when', ['than', 'then', 'after'], '“Hardly had … when” is the fixed pattern. “No sooner had” takes “than”.'),
  blank(3, 'The manager insisted that he ___ present at the review.', 'be', ['is', 'was', 'will be'], 'After verbs such as “insist” and “demand”, formal English uses the base form “be”.'),
  blank(3, 'The new rule had a positive ___ on morale.', 'effect', ['affect', 'affection', 'effort'], '“Effect” is the noun. “Affect” is usually a verb.'),
  [1, 'Which sentence about a report is correct?', 'The report has been sent.', ['The report has been send.', 'The report have been sent.', 'The report has sent been.'], '“Has been” is followed by the past participle, “sent”.'],
  [2, 'Which sentence about a list of items is correct?', 'The list of items is on the desk.', ['The list of items are on the desk.', 'The lists of items is on the desk.', 'The list of item are on the desk.'], 'The verb agrees with “list”, which is singular.'],
  [3, 'Which sentence about walking is correct?', 'Walking home, I saw a rainbow.', ['Walking home, a rainbow was seen.', 'Walking home, a rainbow appeared to me.', 'Walked home, a rainbow I saw.'], 'The person who is walking must be the subject of the main clause.']
];

const written = (category, topic, rows) => rows.map(([level, q, answer, wrong, why]) => ({category, topic, level, q, answer, wrong, why}));
const curated = [...written('Logical', 'Family relations', family), ...written('Logical', 'Conclusions', syllogism),
  ...written('Verbal', 'Vocabulary', vocabulary), ...written('Verbal', 'Grammar', grammar)];

export const aptitudeFocus = ['All', 'Quantitative', 'Logical', 'Verbal'];
const makers = {Quantitative:quantitative, Logical:logical, Verbal:[]};

function build({category, topic, level, q, answer, wrong, why}, rng) {
  const options = shuffle(rng, [answer, ...wrong]);
  return {id:'apt-' + q, kind:'aptitude', role:'aptitude', category, topic, difficulty:level, timeSec:[60, 75, 90][level - 1], q, options, answer:options.indexOf(answer),
    skill:category === 'Verbal' ? 'English ' + topic.toLowerCase() : category === 'Logical' ? 'Logical reasoning' : 'Quantitative aptitude',
    keyPoints:[answer], behavioural:false, modelAnswer:`${String(answer).replace(/\.$/, '')}. ${why}`, tip:'Work it out on paper first, then match your result to the choices.'};
}

// Returns up to `count` different questions, mixed across topics. Only a long Verbal set can run short.
export function aptitudeSet({level, count, focus = 'All'}, seen = new Set(), rng = Math.random) {
  const categories = focus === 'All' ? ['Quantitative', 'Logical', 'Quantitative', 'Verbal', 'Logical'] : [focus];
  const spare = {};
  for (const c of new Set(categories)) spare[c] = [...shuffle(rng, curated.filter(x => x.category === c)).sort((a, b) => Math.abs(a.level - level) - Math.abs(b.level - level))];
  const order = Object.fromEntries(Object.entries(makers).map(([k, list]) => [k, shuffle(rng, list)]));
  const out = [], turns = {};
  for (let i = 0, misses = 0; out.length < count && misses < 400; i++) {
    const c = categories[i % categories.length], n = turns[c] = (turns[c] ?? -1) + 1, list = order[c];
    // One logical question in three is hand-written while they last at the chosen level.
    const hand = c === 'Verbal' || (c === 'Logical' && n % 3 === 1 && spare[c][0]?.level === level);
    let item = hand ? spare[c].shift() : null;
    if (!item && list.length) { const maker = list[n % list.length]; item = {...maker.make(level, rng), category:c, topic:maker.topic, level}; }
    if (!item || seen.has(item.q) || new Set([item.answer, ...item.wrong]).size !== 4) { misses++; continue; }
    misses = 0;
    seen.add(item.q);
    out.push(build(item, rng));
  }
  return out;
}
