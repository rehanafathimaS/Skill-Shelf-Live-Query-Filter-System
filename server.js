// Skill Shelf: find a short course among 250 by searching, ticking categories and choosing a level,
// one page at a time. Start it with "npm run dev", then open http://localhost:3000

const path = require('node:path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

const COURSES = require('./data/courses.seed.json');                    // 250 made-up courses, read once
const CATEGORIES = [...new Set(COURSES.map((c) => c.category))].sort();  // AI, Analytics, ... Security
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const SORTS = ['relevance', 'rating', 'newest', 'shortest'];
const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 48;
const MAX_SEARCH = 100;

// npm run slow (done): every answer from /api/courses waits 0.2 to 1.5 seconds, like a busy server far
// away. Use it to see the loading state, and to test TODO 5: answers can then arrive out of order.
const SLOW = process.argv.includes('--slow');

app.disable('x-powered-by');
app.use(express.static(path.join(__dirname, 'public')));

// ------------------------------------------------------------------ helpers (done)
// Each course's text in lowercase, worked out once when the server starts, so a search does not
// lowercase 250 titles and summaries again on every request.
const TEXT = new Map(COURSES.map((c) => [c.id, {
  title: c.title.toLowerCase(),
  all: [c.title, c.summary, c.author, c.category, ...c.tags].join(' ').toLowerCase(),
}]));

// An error that answers 400 with its message: throw badRequest('...') anywhere in a route.
function badRequest(message) {
  return Object.assign(new Error(message), { status: 400 });
}

// A missing value and an empty one (?level=) mean the same thing: not given.
function given(value) {
  return value !== undefined && value !== '';
}

// A whole number from the query string: '12' -> 12. Not given: the fallback. Anything else ('1.5',
// 'two', '-1'): null.
function wholeNumber(value, fallback) {
  if (!given(value)) return fallback;
  return /^\d{1,6}$/.test(String(value)) ? Number(value) : null;
}

// The words typed in the search box: lowercase, split at spaces, no repeats.
//   '  SQL joins sql ' -> ['sql', 'joins']
function searchWords(search) {
  return [...new Set(search.toLowerCase().split(/\s+/).filter(Boolean))];
}

// How well a course matches the words: 2 points for each word in its title, 1 for a word that is
// only somewhere else (the summary, the teacher, the category or a tag).
function score(course, words) {
  const text = TEXT.get(course.id);
  return words.reduce((sum, w) => sum + (text.title.includes(w) ? 2 : text.all.includes(w) ? 1 : 0), 0);
}

// How many courses of each category are in a list: { AI: 3, Analytics: 12, Cloud: 0, ... }.
function countByCategory(list) {
  const counts = Object.fromEntries(CATEGORIES.map((name) => [name, 0]));
  for (const course of list) counts[course.category] += 1;
  return counts;
}

// ------------------------------------------------------------------ what you build
// TODO 1: read and check the query string. Every value arrives as text, or not at all.
//   search    optional. Trim it. More than MAX_SEARCH characters: 400.
//   category  optional: one or more of CATEGORIES joined by commas ('AI,Design'). Another name: 400.
//   level     optional: one of LEVELS. Anything else: 400.
//   sort      'relevance' when not given, otherwise one of SORTS. Anything else: 400.
//   page      1 when not given, otherwise a whole number from 1 up (use wholeNumber()). Else: 400.
//   limit     DEFAULT_LIMIT when not given, otherwise a whole number from 1 to MAX_LIMIT. Else: 400.
//   For a 400, throw badRequest() with a message that says what is allowed.
//   Return { words: searchWords(search), categories, level, sort, page, limit }.

function readQuery(q) {
  const search = String(q.search ?? '').trim();

  if (search.length > MAX_SEARCH) {
    throw badRequest(`Search must be ${MAX_SEARCH} characters or less.`);
  }

  const categories = given(q.category)
    ? String(q.category).split(',').map((c) => c.trim()).filter(Boolean)
    : [];

  if (categories.some((c) => !CATEGORIES.includes(c))) {
    throw badRequest(`Category must be one or more of: ${CATEGORIES.join(', ')}.`);
  }

  const level = given(q.level) ? String(q.level) : '';

  if (level && !LEVELS.includes(level)) {
    throw badRequest(`Level must be one of: ${LEVELS.join(', ')}.`);
  }

  const sort = given(q.sort) ? String(q.sort) : 'relevance';

  if (!SORTS.includes(sort)) {
    throw badRequest(`Sort must be one of: ${SORTS.join(', ')}.`);
  }

  const page = wholeNumber(q.page, 1);

  if (page === null || page < 1) {
    throw badRequest('Page must be a whole number from 1 or above.');
  }

  const limit = wholeNumber(q.limit, DEFAULT_LIMIT);

  if (limit === null || limit < 1 || limit > MAX_LIMIT) {
    throw badRequest(`Limit must be a whole number from 1 to ${MAX_LIMIT}.`);
  }

  return {
    words: searchWords(search),
    categories,
    level,
    sort,
    page,
    limit,
  };
}


// TODO 2: keep the courses that match all three filters.
//   Words:      every word in query.words is somewhere in the course's text (TEXT.get(course.id).all).
//               Use includes(): what people type is text, not a pattern.
//   Categories: query.categories is empty, or it holds the course's category. Two ticked categories
//               show the courses of both.
//   Level:      query.level is empty, or it is the course's level.

function filterCourses(list, query) {
  return list.filter((course) => {
    const text = TEXT.get(course.id).all;

    const matchesWords = query.words.every((word) =>
      text.includes(word)
    );

    const matchesCategory =
      query.categories.length === 0 ||
      query.categories.includes(course.category);

    const matchesLevel =
      !query.level || query.level === course.level;

    return matchesWords && matchesCategory && matchesLevel;
  });
}

// TODO 3a: sort a copy of the list with list.toSorted(). Never sort COURSES itself.
//   relevance  higher score(course, query.words) first (work the scores out once, before sorting),
//              then the same as rating
//   rating     higher rating first, courses with no rating yet (null) last, then more reviews
//   newest     later publishedAt first
//   shortest   fewer durationMinutes first
//   Every order ends with the lower id first. That breaks every tie, so the order is the same on
//   every request and no course can appear on two pages.

function sortCourses(list, query) {
  const ratings = new Map(
    list.map((course) => [course.id, score(course, query.words)])
  );

  return list.toSorted((a, b) => {
    let result = 0;

    if (query.sort === 'relevance') {
      result = ratings.get(b.id) - ratings.get(a.id);

      if (result === 0) {
        result = (b.rating ?? -1) - (a.rating ?? -1);
      }

      if (result === 0) {
        result = (b.reviews ?? 0) - (a.reviews ?? 0);
      }
    } else if (query.sort === 'rating') {
      if (a.rating === null) result = b.rating === null ? 0 : 1;
      else if (b.rating === null) result = -1;
      else result = b.rating - a.rating;

      if (result === 0) {
        result = (b.reviews ?? 0) - (a.reviews ?? 0);
      }
    } else if (query.sort === 'newest') {
      result = new Date(b.publishedAt) - new Date(a.publishedAt);
    } else if (query.sort === 'shortest') {
      result = a.durationMinutes - b.durationMinutes;
    }

    return result || a.id - b.id;
  });
}


function onePage(sorted, query) {
  const total = sorted.length;
  const totalPages = Math.ceil(total / query.limit);
  const start = (query.page - 1) * query.limit;
  const items = sorted.slice(start, start + query.limit);

  return {
    items,
    page: query.page,
    limit: query.limit,
    total,
    totalPages,
  };
}


// ------------------------------------------------------------------ the API
// GET /api/courses?search=sql&category=AI,Analytics&level=Beginner&sort=rating&page=2&limit=12
app.get('/api/courses', async (req, res) => {
  if (SLOW) await new Promise((done) => setTimeout(done, 200 + Math.random() * 1300));
  const query = readQuery(req.query);
  const matches = filterCourses(COURSES, query);
  // The number beside each category's checkbox follows the search and the level, but not the ticked
  // categories: otherwise ticking AI would put 0 beside every other category.
  const counts = countByCategory(filterCourses(COURSES, { ...query, categories: [] }));
  res.json({ ...onePage(sortCourses(matches, query), query), counts });
});

// GET /api/categories: every category with its number of courses, A to Z.
app.get('/api/categories', (req, res) => {
  const counts = countByCategory(COURSES);
  res.json(CATEGORIES.map((name) => ({ name, total: counts[name] })));
});

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'There is no API route at this address.' });
});

app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong on the server.' : err.message });
});

app.listen(PORT, () => {
  console.log(`Skill Shelf is running at http://localhost:${PORT}${SLOW ? ' (slow answers: on)' : ''}`);
});
