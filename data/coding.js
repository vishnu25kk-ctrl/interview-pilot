// Coding round. Every problem has checked solutions, so the feedback never guesses.
// JavaScript names are camelCase; Python uses the same name in snake_case.
export const snake = name => name.replace(/[A-Z]/g, c => '_' + c.toLowerCase());
export const codingFocus = ['Algorithms', 'SQL', 'Both'];

const TIME = [900, 1200, 1800];
const problem = (difficulty, category, fn, params, q, statement, tests, solution, python, approach, complexity, extra = {}) => ({
  id:'code-' + fn, kind:'coding', language:'algorithm', role:'coding', skill:'Data structures and algorithms', category, difficulty, timeSec:TIME[difficulty - 1],
  q, statement, fn, params, tests, visible:2, solution, python, complexity, behavioural:false, keyPoints:[approach],
  tip:'Say your plan first, test it on the smallest example, then write the code.', modelAnswer:`${approach} ${complexity}`, ...extra
});

const algorithms = [
  problem(1, 'Arrays', 'twoSum', ['nums', 'target'], 'Two numbers that reach a target',
    'Given a list of whole numbers and a target, return the positions of the two numbers that add up to the target, smaller position first. There is always exactly one answer.',
    [[[[2, 7, 11, 15], 9], [0, 1]], [[[3, 2, 4], 6], [1, 2]], [[[3, 3], 6], [0, 1]], [[[-4, 9, 1, 4], 0], [0, 3]], [[[5, 75, 25], 100], [1, 2]]],
    `function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const other = target - nums[i];
    if (seen.has(other)) return [seen.get(other), i];
    seen.set(nums[i], i);
  }
}`,
    `def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        if target - n in seen:
            return [seen[target - n], i]
        seen[n] = i`,
    'Remember each number and its position in a hash map. For every new number, look up the partner it needs.', 'Time O(n), space O(n).'),
  problem(1, 'Strings', 'isPalindrome', ['text'], 'Reads the same both ways',
    'Return true if the text reads the same forwards and backwards. Ignore capital letters, spaces and punctuation. Empty text counts as true.',
    [[['Never odd or even'], true], [['Interview'], false], [[''], true], [['A man, a plan, a canal: Panama'], true], [['ab2ba!'], true], [['12 31'], false]],
    `function isPalindrome(text) {
  const clean = text.toLowerCase().replace(/[^a-z0-9]/g, '');
  let left = 0, right = clean.length - 1;
  while (left < right) if (clean[left++] !== clean[right--]) return false;
  return true;
}`,
    `def is_palindrome(text):
    clean = [c for c in text.lower() if c.isalnum()]
    return clean == clean[::-1]`,
    'Keep only letters and digits in lower case, then compare from both ends towards the middle.', 'Time O(n), space O(n).'),
  problem(1, 'Hash maps', 'isAnagram', ['a', 'b'], 'Same letters, different order',
    'Return true if the two words use exactly the same letters the same number of times.',
    [[['listen', 'silent'], true], [['code', 'cope'], false], [['aab', 'abb'], false], [['', ''], true], [['night', 'things'], false], [['triangle', 'integral'], true]],
    `function isAnagram(a, b) {
  if (a.length !== b.length) return false;
  const count = {};
  for (const c of a) count[c] = (count[c] || 0) + 1;
  for (const c of b) {
    if (!count[c]) return false;
    count[c]--;
  }
  return true;
}`,
    `from collections import Counter

def is_anagram(a, b):
    return Counter(a) == Counter(b)`,
    'Count each letter in the first word, then use up those counts with the second word.', 'Time O(n), space O(1) for a fixed alphabet.'),
  problem(1, 'Arrays', 'maxProfit', ['prices'], 'Best day to buy and sell',
    'Each number is a share price on one day. You may buy once and sell once on a later day. Return the largest profit, or 0 if no profit is possible.',
    [[[[7, 1, 5, 3, 6, 4]], 5], [[[7, 6, 4, 3, 1]], 0], [[[]], 0], [[[2, 9, 1, 5]], 7], [[[3, 3, 3]], 0], [[[1, 2, 3, 10]], 9]],
    `function maxProfit(prices) {
  let lowest = Infinity, best = 0;
  for (const price of prices) {
    lowest = Math.min(lowest, price);
    best = Math.max(best, price - lowest);
  }
  return best;
}`,
    `def max_profit(prices):
    lowest, best = float('inf'), 0
    for price in prices:
        lowest = min(lowest, price)
        best = max(best, price - lowest)
    return best`,
    'Go through the days once. Track the lowest price so far and the best profit if you sold today.', 'Time O(n), space O(1).'),
  problem(1, 'Stacks', 'isBalanced', ['text'], 'Matching brackets',
    'The text contains only the characters ( ) [ ] { }. Return true if every bracket is closed by the right type in the right order.',
    [[['([]){}'], true], [['([)]'], false], [[''], true], [['((('], false], [[']'], false], [['{[()()]}'], true]],
    `function isBalanced(text) {
  const pairs = {')': '(', ']': '[', '}': '{'};
  const stack = [];
  for (const c of text) {
    if (!pairs[c]) stack.push(c);
    else if (stack.pop() !== pairs[c]) return false;
  }
  return stack.length === 0;
}`,
    `def is_balanced(text):
    pairs = {')': '(', ']': '[', '}': '{'}
    stack = []
    for c in text:
        if c not in pairs:
            stack.append(c)
        elif not stack or stack.pop() != pairs[c]:
            return False
    return not stack`,
    'Push opening brackets on a stack. Each closing bracket must match the last one pushed, and the stack must end empty.', 'Time O(n), space O(n).'),
  problem(1, 'Maths', 'missingNumber', ['nums'], 'Find the missing number',
    'The list holds different whole numbers from 0 to n, with exactly one missing. n is the length of the list. Return the missing number.',
    [[[[3, 0, 1]], 2], [[[0, 1]], 2], [[[1]], 0], [[[9, 6, 4, 2, 3, 5, 7, 0, 1]], 8], [[[0]], 1]],
    `function missingNumber(nums) {
  const n = nums.length;
  return n * (n + 1) / 2 - nums.reduce((sum, x) => sum + x, 0);
}`,
    `def missing_number(nums):
    n = len(nums)
    return n * (n + 1) // 2 - sum(nums)`,
    'The numbers 0 to n add up to n(n + 1)/2. Subtract the actual total and the missing number is left.', 'Time O(n), space O(1).'),

  problem(2, 'Sliding window', 'longestUnique', ['text'], 'Longest run without repeats',
    'Return the length of the longest part of the text, without gaps, in which no character appears twice.',
    [[['abcabcbb'], 3], [['bbbb'], 1], [[''], 0], [['pwwkew'], 3], [['abba'], 2], [['dvdf'], 3], [['a b c'], 3]],
    `function longestUnique(text) {
  const last = new Map();
  let start = 0, best = 0;
  for (let i = 0; i < text.length; i++) {
    if (last.has(text[i])) start = Math.max(start, last.get(text[i]) + 1);
    last.set(text[i], i);
    best = Math.max(best, i - start + 1);
  }
  return best;
}`,
    `def longest_unique(text):
    last, start, best = {}, 0, 0
    for i, c in enumerate(text):
        if c in last:
            start = max(start, last[c] + 1)
        last[c] = i
        best = max(best, i - start + 1)
    return best`,
    'Slide a window over the text. When a character repeats, move the start just past its previous position, never backwards.', 'Time O(n), space O(k) for k different characters.'),
  problem(2, 'Hash maps', 'groupAnagrams', ['words'], 'Group words with the same letters',
    'Put words that use exactly the same letters into the same group. Return the list of groups. The order of groups and of words inside them does not matter.',
    [[[['eat', 'tea', 'tan', 'ate', 'nat', 'bat']], [['eat', 'tea', 'ate'], ['tan', 'nat'], ['bat']]], [[['a']], [['a']]], [[[]], []], [[['ab', 'ba', 'abc', 'cab', 'x']], [['ab', 'ba'], ['abc', 'cab'], ['x']]], [[['ddd', 'dd', 'd']], [['ddd'], ['dd'], ['d']]]],
    `function groupAnagrams(words) {
  const groups = new Map();
  for (const word of words) {
    const key = [...word].sort().join('');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(word);
  }
  return [...groups.values()];
}`,
    `def group_anagrams(words):
    groups = {}
    for word in words:
        groups.setdefault(''.join(sorted(word)), []).append(word)
    return list(groups.values())`,
    'Sort the letters of each word to make a key. Words with the same key belong together in a hash map.', 'Time O(n · k log k) for n words of length k, space O(n · k).', {anyOrder:true}),
  problem(2, 'Intervals', 'mergeMeetings', ['meetings'], 'Merge overlapping meetings',
    'Each meeting is a pair [start, end]. Merge meetings that overlap or touch, and return the result sorted by start time.',
    [[[[[1, 3], [2, 6], [8, 10]]], [[1, 6], [8, 10]]], [[[[1, 4], [4, 5]]], [[1, 5]]], [[[]], []], [[[[5, 6], [1, 9], [2, 3]]], [[1, 9]]], [[[[10, 12], [1, 2], [3, 4]]], [[1, 2], [3, 4], [10, 12]]]],
    `function mergeMeetings(meetings) {
  const sorted = [...meetings].sort((a, b) => a[0] - b[0]);
  const result = [];
  for (const [start, end] of sorted) {
    const last = result[result.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else result.push([start, end]);
  }
  return result;
}`,
    `def merge_meetings(meetings):
    result = []
    for start, end in sorted(meetings):
        if result and start <= result[-1][1]:
            result[-1][1] = max(result[-1][1], end)
        else:
            result.append([start, end])
    return result`,
    'Sort by start time. Extend the last merged meeting when the next one starts before it ends; otherwise add a new one.', 'Time O(n log n), space O(n).'),
  problem(2, 'Arrays', 'productExceptSelf', ['nums'], 'Product of all the others',
    'Return a list where each position holds the product of every other number in the list. Do not use division, because the list may contain zeros.',
    [[[[1, 2, 3, 4]], [24, 12, 8, 6]], [[[2, 0, 3]], [0, 6, 0]], [[[0, 0, 5]], [0, 0, 0]], [[[-1, 4, 2]], [8, -2, -4]], [[[5, 6]], [6, 5]]],
    `function productExceptSelf(nums) {
  const result = nums.map(() => 1);
  let before = 1, after = 1;
  for (let i = 0; i < nums.length; i++) {
    result[i] *= before;
    before *= nums[i];
  }
  for (let i = nums.length - 1; i >= 0; i--) {
    result[i] *= after;
    after *= nums[i];
  }
  return result;
}`,
    `def product_except_self(nums):
    result = [1] * len(nums)
    before = after = 1
    for i in range(len(nums)):
        result[i] *= before
        before *= nums[i]
    for i in range(len(nums) - 1, -1, -1):
        result[i] *= after
        after *= nums[i]
    return result`,
    'Each answer is the product of everything before it times everything after it. Build both with one pass in each direction.', 'Time O(n), space O(1) beyond the result.'),
  problem(2, 'Dynamic programming', 'maxSubarray', ['nums'], 'Largest total in a row',
    'Return the largest sum you can get from one or more neighbouring numbers. The list has at least one number.',
    [[[[-2, 1, -3, 4, -1, 2, 1, -5, 4]], 6], [[[5, 4, -1, 7, 8]], 23], [[[-3]], -3], [[[-5, -2, -9]], -2], [[[1, -1, 1, -1, 1]], 1]],
    `function maxSubarray(nums) {
  let current = nums[0], best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    current = Math.max(nums[i], current + nums[i]);
    best = Math.max(best, current);
  }
  return best;
}`,
    `def max_subarray(nums):
    current = best = nums[0]
    for n in nums[1:]:
        current = max(n, current + n)
        best = max(best, current)
    return best`,
    'At each number, either extend the current run or start again from here, whichever is larger. This is Kadane’s algorithm.', 'Time O(n), space O(1).'),
  problem(2, 'Graphs', 'countIslands', ['grid'], 'Count the islands',
    'The grid holds 1 for land and 0 for water. Land squares that touch up, down, left or right form one island. Return the number of islands.',
    [[[[[1, 1, 0], [0, 1, 0], [0, 0, 1]]], 2], [[[[0, 0], [0, 0]]], 0], [[[[1]]], 1], [[[[1, 0, 1], [0, 1, 0], [1, 0, 1]]], 5], [[[[1, 1, 1], [1, 0, 1], [1, 1, 1]]], 1]],
    `function countIslands(grid) {
  const land = grid.map(row => [...row]);
  const sink = (r, c) => {
    if (!land[r]?.[c]) return;
    land[r][c] = 0;
    sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1);
  };
  let count = 0;
  for (let r = 0; r < land.length; r++)
    for (let c = 0; c < land[r].length; c++)
      if (land[r][c]) { count++; sink(r, c); }
  return count;
}`,
    `def count_islands(grid):
    land = {(r, c) for r, row in enumerate(grid) for c, v in enumerate(row) if v}
    count = 0
    while land:
        count += 1
        stack = [land.pop()]
        while stack:
            r, c = stack.pop()
            for near in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if near in land:
                    land.remove(near)
                    stack.append(near)
    return count`,
    'Scan the grid. Each time you find land, count one island and mark every connected square as visited.', 'Time O(rows × columns), space O(rows × columns).'),
  problem(2, 'Dynamic programming', 'fewestCoins', ['coins', 'amount'], 'Fewest coins',
    'You have unlimited coins of each value. Return the fewest coins that make the amount exactly, or -1 if it cannot be made.',
    [[[[1, 2, 5], 11], 3], [[[2], 3], -1], [[[1], 0], 0], [[[1, 3, 4], 6], 2], [[[5, 10], 30], 3], [[[7, 9], 5], -1]],
    `function fewestCoins(coins, amount) {
  const best = Array(amount + 1).fill(Infinity);
  best[0] = 0;
  for (let total = 1; total <= amount; total++)
    for (const coin of coins)
      if (coin <= total) best[total] = Math.min(best[total], best[total - coin] + 1);
  return best[amount] === Infinity ? -1 : best[amount];
}`,
    `def fewest_coins(coins, amount):
    best = [0] + [float('inf')] * amount
    for total in range(1, amount + 1):
        for coin in coins:
            if coin <= total:
                best[total] = min(best[total], best[total - coin] + 1)
    return -1 if best[amount] == float('inf') else best[amount]`,
    'Work out the fewest coins for every amount from 1 upwards, using the smaller answers. Always taking the largest coin can be wrong.', 'Time O(amount × coins), space O(amount).'),

  problem(3, 'Two pointers', 'trappedWater', ['heights'], 'Water trapped between walls',
    'Each number is the height of a wall one unit wide. Return how many units of rain water stay trapped between the walls.',
    [[[[0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1]], 6], [[[4, 2, 0, 3, 2, 5]], 9], [[[]], 0], [[[1, 2, 3]], 0], [[[3, 0, 3]], 3], [[[5, 1, 2, 1, 4]], 8]],
    `function trappedWater(heights) {
  let left = 0, right = heights.length - 1, maxLeft = 0, maxRight = 0, water = 0;
  while (left < right) {
    if (heights[left] < heights[right]) {
      maxLeft = Math.max(maxLeft, heights[left]);
      water += maxLeft - heights[left++];
    } else {
      maxRight = Math.max(maxRight, heights[right]);
      water += maxRight - heights[right--];
    }
  }
  return water;
}`,
    `def trapped_water(heights):
    left, right = 0, len(heights) - 1
    max_left = max_right = water = 0
    while left < right:
        if heights[left] < heights[right]:
            max_left = max(max_left, heights[left])
            water += max_left - heights[left]
            left += 1
        else:
            max_right = max(max_right, heights[right])
            water += max_right - heights[right]
            right -= 1
    return water`,
    'Move two pointers inwards from the ends. The lower side decides the water level, so add its highest wall so far minus its height.', 'Time O(n), space O(1).'),
  problem(3, 'Dynamic programming', 'editDistance', ['a', 'b'], 'Fewest edits between two words',
    'One edit inserts, deletes or replaces a single character. Return the fewest edits that turn the first word into the second.',
    [[['horse', 'ros'], 3], [['cat', 'cut'], 1], [['', 'abc'], 3], [['same', 'same'], 0], [['intention', 'execution'], 5], [['ab', 'ba'], 2]],
    `function editDistance(a, b) {
  let row = Array.from({length: b.length + 1}, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = a[i - 1] === b[j - 1] ? row[j - 1] : 1 + Math.min(row[j - 1], row[j], next[j - 1]);
    row = next;
  }
  return row[b.length];
}`,
    `def edit_distance(a, b):
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        nxt = [i]
        for j, y in enumerate(b, 1):
            nxt.append(row[j - 1] if x == y else 1 + min(row[j - 1], row[j], nxt[j - 1]))
        row = nxt
    return row[-1]`,
    'Fill a table of answers for every pair of prefixes. Equal letters cost nothing; otherwise take the cheapest of replace, delete and insert, plus one.', 'Time O(m × n), space O(n) with one row.'),
  problem(3, 'Sliding window', 'smallestWindow', ['text', 'need'], 'Shortest part with all the letters',
    'Return the shortest part of the text that contains every character of need, counting repeats. Return an empty string if there is none. The tests have only one shortest answer.',
    [[['ADOBECODEBANC', 'ABC'], 'BANC'], [['a', 'aa'], ''], [['a', 'a'], 'a'], [['aabbc', 'abb'], 'abb'], [['xyz', 'q'], ''], [['cabwefgewcwaefgcf', 'cae'], 'cwae']],
    `function smallestWindow(text, need) {
  const count = {};
  for (const c of need) count[c] = (count[c] || 0) + 1;
  let missing = need.length, start = 0, best = '';
  for (let end = 0; end < text.length; end++) {
    const c = text[end];
    if (count[c] > 0) missing--;
    count[c] = (count[c] || 0) - 1;
    while (missing === 0) {
      if (!best || end - start + 1 < best.length) best = text.slice(start, end + 1);
      if (++count[text[start++]] > 0) missing++;
    }
  }
  return best;
}`,
    `from collections import Counter

def smallest_window(text, need):
    count, missing = Counter(need), len(need)
    start, best = 0, ''
    for end, c in enumerate(text):
        if count[c] > 0:
            missing -= 1
        count[c] -= 1
        while missing == 0:
            if not best or end - start + 1 < len(best):
                best = text[start:end + 1]
            count[text[start]] += 1
            if count[text[start]] > 0:
                missing += 1
            start += 1
    return best`,
    'Grow a window until it holds every needed character, then shrink it from the left while it still does. Keep the shortest.', 'Time O(n + m), space O(k) for k different characters.'),
  problem(3, 'Stacks', 'largestRectangle', ['heights'], 'Largest rectangle in a bar chart',
    'Each number is the height of a bar one unit wide. Return the area of the largest rectangle that fits inside the bars.',
    [[[[2, 1, 5, 6, 2, 3]], 10], [[[2, 4]], 4], [[[]], 0], [[[3, 3, 3]], 9], [[[1, 2, 3, 4, 5]], 9], [[[6, 1, 6]], 6]],
    `function largestRectangle(heights) {
  const stack = [];
  let best = 0;
  for (let i = 0; i <= heights.length; i++) {
    const height = i < heights.length ? heights[i] : 0;
    while (stack.length && heights[stack[stack.length - 1]] >= height) {
      const top = heights[stack.pop()];
      const left = stack.length ? stack[stack.length - 1] + 1 : 0;
      best = Math.max(best, top * (i - left));
    }
    stack.push(i);
  }
  return best;
}`,
    `def largest_rectangle(heights):
    stack, best = [], 0
    for i, height in enumerate(heights + [0]):
        while stack and heights[stack[-1]] >= height:
            top = heights[stack.pop()]
            left = stack[-1] + 1 if stack else 0
            best = max(best, top * (i - left))
        stack.append(i)
    return best`,
    'Keep a stack of bars with rising heights. When a lower bar arrives, each taller bar on the stack has found its right edge, so work out its area.', 'Time O(n), space O(n).')
];

const company = (departments, employees) => `CREATE TABLE departments (id INTEGER PRIMARY KEY, name TEXT);
CREATE TABLE employees (id INTEGER PRIMARY KEY, name TEXT, salary INTEGER, department_id INTEGER, manager_id INTEGER);
INSERT INTO departments VALUES ${departments};
INSERT INTO employees VALUES ${employees};`;
const shop = (customers, orders) => `CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, city TEXT);
CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER, amount INTEGER, order_date TEXT);
INSERT INTO customers VALUES ${customers};
INSERT INTO orders VALUES ${orders};`;
const staff = {tables:'departments(id, name)\nemployees(id, name, salary, department_id, manager_id)', data:[
  company(`(1,'Engineering'),(2,'Sales'),(3,'HR')`, `(1,'Asha',90000,1,NULL),(2,'Ben',70000,1,1),(3,'Chitra',70000,2,1),(4,'Dev',50000,2,3),(5,'Esha',95000,1,1)`),
  company(`(1,'Engineering'),(2,'Sales'),(3,'HR'),(4,'Legal')`, `(1,'Kiran',60000,2,NULL),(2,'Lata',60000,2,1),(3,'Mohan',40000,3,1),(4,'Nisha',65000,2,1),(5,'Omar',30000,NULL,4),(6,'Priya',88000,1,1),(7,'Ravi',88000,1,6)`),
  company(`(1,'Support'),(2,'Finance')`, `(1,'Uma',45000,1,NULL),(2,'Vik',45000,1,1)`)]};
const sales = {tables:'customers(id, name, city)\norders(id, customer_id, amount, order_date)', data:[
  shop(`(1,'Anu','Chennai'),(2,'Bala','Mumbai'),(3,'Charu','Delhi')`, `(1,1,500,'2026-01-05'),(2,1,700,'2026-01-20'),(3,2,300,'2026-02-02'),(4,1,200,'2026-02-10')`),
  shop(`(1,'Farah','Pune'),(2,'Gopi','Pune'),(3,'Hari','Kochi'),(4,'Indu','Delhi')`, `(1,3,900,'2026-01-31'),(2,3,100,'2026-02-01'),(3,1,1000,'2026-02-15'),(4,2,50,'2026-03-01'),(5,1,250,'2026-03-09'),(6,3,400,'2026-03-20')`),
  shop(`(1,'Jaya','Agra')`, `(1,1,10,'2025-12-31'),(2,1,20,'2026-01-01')`)]};
const query = (difficulty, category, id, q, statement, set, solution, approach, extra = {}) => ({
  id:'sql-' + id, kind:'coding', language:'sql', role:'coding', skill:'SQL', category, difficulty, timeSec:[480, 720, 1080][difficulty - 1], q, statement,
  tables:set.tables, data:set.data, visible:1, solution, ordered:false, behavioural:false, keyPoints:[approach], modelAnswer:approach,
  tip:'Find the tables you need, then the join, then the filter and the grouping.', ...extra
});
const sql = [
  query(1, 'SQL filtering', 'above', 'High earners', 'Return the name and salary of every employee who earns more than 60000, highest salary first. Break ties by name.', staff,
    'SELECT name, salary\nFROM employees\nWHERE salary > 60000\nORDER BY salary DESC, name;', 'Filter rows with WHERE, then sort by salary in descending order and by name.', {ordered:true}),
  query(1, 'SQL grouping', 'count', 'Orders per customer', 'Return each customer_id that has placed an order, and how many orders they placed.', sales,
    'SELECT customer_id, COUNT(*) AS orders\nFROM orders\nGROUP BY customer_id;', 'Group the orders by customer and count the rows in each group.'),
  query(1, 'SQL joins', 'teams', 'Employees and departments', 'Return each employee’s name with their department’s name. Leave out employees who have no department.', staff,
    'SELECT e.name, d.name\nFROM employees e\nJOIN departments d ON d.id = e.department_id;', 'An inner join on the department ID keeps only employees with a matching department.'),
  query(2, 'SQL joins', 'none', 'Customers with no orders', 'Return the names of customers who have never placed an order.', sales,
    'SELECT c.name\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nWHERE o.id IS NULL;', 'A left join keeps every customer. Those without a matching order have NULL in the order columns.'),
  query(2, 'SQL grouping', 'averages', 'Departments with high average pay', 'Return the name and average salary of each department whose average salary is above 55000.', staff,
    'SELECT d.name, AVG(e.salary) AS average\nFROM departments d\nJOIN employees e ON e.department_id = d.id\nGROUP BY d.id, d.name\nHAVING AVG(e.salary) > 55000;', 'Join, group by department and filter the groups with HAVING, because WHERE runs before grouping.'),
  query(2, 'SQL joins', 'managers', 'Paid more than the manager', 'Return the names of employees who earn more than their own manager.', staff,
    'SELECT e.name\nFROM employees e\nJOIN employees m ON m.id = e.manager_id\nWHERE e.salary > m.salary;', 'Join the table to itself: one copy for the employee and one for the manager.'),
  query(3, 'SQL windows', 'top', 'Top earner in each department', 'Return the department name, employee name and salary for the highest paid people in each department. Include everyone who ties for first place.', staff,
    `SELECT department, name, salary
FROM (
  SELECT d.name AS department, e.name, e.salary,
         RANK() OVER (PARTITION BY d.id ORDER BY e.salary DESC) AS place
  FROM employees e
  JOIN departments d ON d.id = e.department_id
)
WHERE place = 1;`, 'Rank salaries inside each department with a window function and keep rank 1. RANK keeps ties; ROW_NUMBER would drop them.'),
  query(3, 'SQL subqueries', 'second', 'Second highest salary', 'Return the second highest different salary in the employees table as one value. Return NULL if there is none.', staff,
    'SELECT MAX(salary) AS second_highest\nFROM employees\nWHERE salary < (SELECT MAX(salary) FROM employees);', 'Find the largest salary that is below the maximum. MAX over no rows gives NULL, which covers the edge case.'),
  query(3, 'SQL windows', 'running', 'Running total of sales', 'Return each order_date with the total sales up to and including that date, earliest date first. Every date appears once.', sales,
    'SELECT order_date, SUM(amount) OVER (ORDER BY order_date) AS running_total\nFROM orders\nORDER BY order_date;', 'SUM as a window function, ordered by date, adds up all rows to the current date.', {ordered:true})
];

export const codingProblems = [...algorithms, ...sql];

export function codingSet({level, count, focus = 'Algorithms'}, rng = Math.random) {
  const pool = codingProblems.filter(p => focus === 'Both' || (focus === 'SQL') === (p.language === 'sql'));
  return pool.map(p => ({p, rank:Math.abs(p.difficulty - level) + rng()})).sort((a, b) => a.rank - b.rank).slice(0, count).map(x => x.p);
}

export const starter = (p, language) => language === 'sql' ? '-- Write your query here\nSELECT '
  : language === 'python' ? `def ${snake(p.fn)}(${p.params.map(snake).join(', ')}):\n    # Write your code here\n    `
  : `function ${p.fn}(${p.params.join(', ')}) {\n  // Write your code here\n  \n}`;
export const solutionFor = (p, language) => language === 'python' ? p.python : p.solution;
