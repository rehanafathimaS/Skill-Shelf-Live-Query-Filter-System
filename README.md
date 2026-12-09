# Skill Shelf – Live Query Filter System

Skill Shelf is a full-stack course discovery application that allows users to explore and find 250 courses across different categories and skill levels. It provides live search, multiple filters, sorting options, and pagination for a smooth browsing experience.

**Live Application:** https://skill-shelf-course-finder.onrender.com

**GitHub Repository:** https://github.com/rehanafathimaS/Skill-Shelf-Live-Query-Filter-System

**Built for:** Workora Full Stack Development – Task 7 (Live Query Filter System)

## Features

## Features

- Search across course titles, summaries, instructors, and tags.
- Search supports multiple words in any order.
- Filter courses by multiple categories.
- Filter courses by skill level.
- Sort courses by relevance, rating, newest, and shortest duration.
- Pagination with numbered page navigation.
- Debounced search to reduce unnecessary API requests.
- AbortController to cancel outdated requests.
- URL updates to preserve search and filter state.
- Loading, empty, and error states.
- Responsive user interface for different screen sizes.

## Screenshots

### Application Dashboard
![Skill Shelf Dashboard](screenshot.png)

### Course Search & Filtering
![Skill Shelf Search and Filter](screenshot-1.png)

## Technologies Used

- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Node.js
- **API:** REST API
- **Testing:** Node.js test runner and custom API checks
- **Deployment:** Render
- **Version Control:** Git and GitHub

## Project Structure

```text
skill-shelf-course-finder/
├── data/
│   └── courses.seed.json
├── public/
│   ├── app.js
│   ├── helpers.mjs
│   ├── index.html
│   └── style.css
├── test/
│   └── helpers.test.mjs
├── check-api.mjs
├── package.json
├── server.js
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 22 or newer
- npm

### Installation

1. Clone the repository:

```bash
git clone https://github.com/rehanafathimaS/skill-shelf-course-finder.git
```

2. Navigate to the project folder:

```bash
cd skill-shelf-course-finder
```

3. Install dependencies:

```bash
npm install
```

4. Start the development server:

```bash
npm run dev
```

5. Open the application:

```text
http://localhost:3000
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/courses` | Retrieves courses with search, filters, sorting, and pagination. |
| GET | `/api/categories` | Retrieves available categories and course counts. |

### Supported Query Parameters

- `search` – Search courses using keywords.
- `category` – Filter by one or more categories.
- `level` – Filter by skill level.
- `sort` – Sort by relevance, rating, newest, or shortest.
- `page` – Select the page number.
- `limit` – Set the number of courses per page.

## Testing

The project was tested using automated unit tests and API checks.

- **8/8 unit tests passed** using `npm test`.
- **17/17 API checks passed** using `npm run check`.
- Live API testing was also completed successfully against the deployed Render application.
- Manually tested search, category filters, level filters, sorting, and pagination.

## What I Learned

Through this project, I improved my understanding of building REST APIs using Node.js and implementing dynamic search and filtering features. I learned how debouncing and AbortController help manage search requests efficiently. I also gained practical experience with pagination, automated testing, GitHub version control, and deploying a full-stack application using Render.

## Author

**Syed Rehana Fathima S**

GitHub: https://github.com/rehanafathimaS
