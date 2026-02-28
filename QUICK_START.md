# Quick Start Guide - Fiber AI Technology Search

## Running the Application

### Start Development Server
```bash
npm run dev
```

**Output:**
```
⚠ Port 3000 is in use, trying 3001 instead.
  ▲ Next.js 14.2.3
  - Local:        http://localhost:3001
  ✓ Ready in 3s
```

The application will open at **http://localhost:3001**

### Available Commands

```bash
# Start development server
npm run dev

# Run setup script (populate database)
npm run setup

# Run tests
npm test

# Build for production
npm run build

# Start production server
npm start
```

---

## Accessing Features

### Home Page
URL: `http://localhost:3001`

**What you'll see:**
- Search form with filters
- Results table (initially empty)
- Export buttons (CSV, JSON)

### Search Filters Available

1. **Company Name** - Text search across company names
2. **Domain** - Text search by website domain
3. **Category** - Dropdown with 24 categories (adult, automotive, etc.)
4. **Country** - Dropdown with 9 countries (US, UK, AU, etc.)
5. **Technology Count** - Min/Max range selector
6. **Technologies** - Multi-select with autocomplete
   - AND mode: Results must have ALL selected technologies
   - OR mode: Results match ANY selected technology
7. **Exclude Technologies** - Remove specific technologies from results

### Making Search Requests

#### Example 1: Find companies in UK
1. Select "Country: GB" 
2. Click "Search"
3. See all UK companies

#### Example 2: Find companies with specific tech stack
1. Type "JavaScript" in technologies field
2. Type "React" in technologies field
3. Toggle "AND" mode (find companies with BOTH)
4. Click "Search"

#### Example 3: Find SaaS companies with 5+ technologies
1. Select "Category: SaaS"
2. Set "Tech Count" min to 5
3. Click "Search"

### API Endpoints

#### GET /api/filters
Returns all available filter options
```bash
curl http://localhost:3001/api/filters
```

**Response:**
```json
{
  "technologies": [
    { "id": "1", "name": "JavaScript", "category": "Programming Language" },
    ...
  ],
  "categories": ["SaaS", "E-commerce", "Development", ...],
  "countries": ["US", "UK", "AU", ...]
}
```

#### POST /api/search
Execute search with filters
```bash
curl -X POST http://localhost:3001/api/search \
  -H "Content-Type: application/json" \
  -d '{
    "filters": {
      "companyName": "",
      "domain": "",
      "category": "SaaS",
      "country": "",
      "minTechCount": 5,
      "maxTechCount": 999,
      "technologies": [],
      "shouldIncludeAll": false,
      "excludedTechnologies": []
    },
    "limit": 10,
    "offset": 0
  }'
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "123",
      "name": "Company Name",
      "domain": "example.com",
      "category": "SaaS",
      "country": "US",
      "techCount": 7,
      "technologies": [
        { "id": "1", "name": "JavaScript" },
        { "id": "2", "name": "React" }
      ]
    }
  ],
  "total": 156,
  "page": 1,
  "pageSize": 10,
  "totalPages": 16
}
```

### Export Results

**CSV Format**
- Click "Export CSV" button
- Downloads `search-results-[timestamp].csv`
- Includes all columns: ID, Company, Domain, Category, Country, Tech Count

**JSON Format**
- Click "Export JSON" button
- Downloads `search-results-[timestamp].json`
- Contains full result data with technologies

---

## Database Information

### Database Files
- Main: `/home/punkit-kumar/Desktop/Startup/FiberAI/fiber_ai.db`
- Schema: Automatically created by setup script

### Tables

**companies** (6,689 records)
```sql
CREATE TABLE companies (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  domain TEXT UNIQUE,
  category TEXT,
  country TEXT
);
```

**technologies** (155 records)
```sql
CREATE TABLE technologies (
  id INTEGER PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  category TEXT
);
```

**company_technologies** (1,543 relationships)
```sql
CREATE TABLE company_technologies (
  company_id INTEGER,
  technology_id INTEGER,
  FOREIGN KEY (company_id) REFERENCES companies(id),
  FOREIGN KEY (technology_id) REFERENCES technologies(id)
);
```

---

## Troubleshooting

### Port Already in Use
**Problem:** Port 3000 is already in use  
**Solution:** Application will automatically use next available port (3001, 3002, etc.)  
**Verify:** Check the console output for the actual port

### Database Not Found
**Problem:** `fiber_ai.db` doesn't exist  
**Solution:** Run setup script
```bash
npm run setup
```

### Empty Search Results
**Problem:** No results showing despite valid filters  
**Solution:** 
1. Check server logs for errors
2. Verify database is populated: `npm run setup`
3. Try empty search (no filters)

### Tests Failing
**Problem:** Tests fail with connection refused
**Solution:** 
1. Start dev server: `npm run dev`
2. Wait 5 seconds for server to initialize
3. Run tests: `npm test`

### Slow Performance
**Problem:** Searches taking > 1 second
**Solution:**
1. First request compiles code (normal)
2. Subsequent requests should be < 20ms
3. If slow, check system resources: `top` or Task Manager

---

## Understanding Search Results

### Result Table Columns

| Column | Description |
|--------|-------------|
| Company | Full company name (clickable domain link) |
| Domain | Website URL |
| Category | Industry/category classification |
| Country | Two-letter country code |
| Tech Count | Number of technologies used |
| Technologies | List of detected technologies |

### Pagination

- **Page size:** 10 results per page (default)
- **Navigation:** First, Previous, Next, Last buttons
- **Info:** Shows "Showing X to Y of Z results"
- **Pages:** Maximum 669 pages (6,689 / 10)

### Technology Display

- Shows up to 5 technologies per row
- Click "+X more" to see all technologies
- Technologies are clickable (can filter by them)

---

## Performance Metrics

### Expected Response Times
- First request (includes compilation): 500-750ms
- Subsequent requests: 10-50ms
- Export (CSV): < 100ms
- Export (JSON): < 100ms

### Database Performance
- Search with filters: 10-30ms
- Pagination change: 5-15ms
- Tech count filtering: 15-25ms

---

## API Filter Reference

### Filter Combinations

**AND Logic (must have ALL technologies)**
```json
{
  "technologies": ["JavaScript", "React"],
  "shouldIncludeAll": true
}
```

**OR Logic (must have ANY technology)**
```json
{
  "technologies": ["JavaScript", "React"],
  "shouldIncludeAll": false
}
```

**NOT Logic (exclude technologies)**
```json
{
  "excludedTechnologies": ["jQuery", "Angular"]
}
```

**Range Filter (tech count between 5-10)**
```json
{
  "minTechCount": 5,
  "maxTechCount": 10
}
```

**All Filters Combined**
```json
{
  "companyName": "startup",
  "domain": ".io",
  "category": "SaaS",
  "country": "US",
  "minTechCount": 3,
  "maxTechCount": 50,
  "technologies": ["JavaScript", "Node.js"],
  "shouldIncludeAll": true,
  "excludedTechnologies": ["jQuery"]
}
```

---

## Common Search Examples

### Find well-funded startups
```
Category: Startup
Tech Count: Min 8
Technologies: JavaScript, React
```

### Find established enterprises
```
Category: Enterprise
Country: US
Tech Count: Min 15
```

### Find healthtech companies
```
Category: HealthTech
Domain contains: .health or .medical
```

### Find competitors of Shopify
```
Category: E-commerce
Technology: JavaScript
Tech Count: Min 5
```

### Find Python-based companies
```
Technology: Python
Tech Count: Min 5
```

---

## Development Workflow

### For Development
```bash
# Terminal 1: Start dev server
npm run dev

# Terminal 2: Run tests
npm test

# Terminal 3: Monitor git changes
git status
```

### Building for Production
```bash
npm run build
npm start
```

### Adding New Features
1. Add database schema changes to `src/setup.ts`
2. Create new API routes in `src/app/api/`
3. Add React components in `src/components/`
4. Test with `npm test`
5. Rebuild with `npm run build`

---

## Tech Stack

- **Framework:** Next.js 14.2.3
- **Language:** TypeScript 5
- **Database:** SQLite 3
- **Frontend:** React 18
- **Styling:** Tailwind CSS 3.4.1
- **HTTP Client:** Axios 1.7.2
- **Testing:** Custom test suite with ts-node

---

## Support

For issues or questions:

1. **Check logs** - Look at server console output
2. **Run tests** - `npm test` will validate functionality
3. **Review docs** - See README.md for detailed documentation
4. **Re-setup** - Run `npm run setup` to reset database

---

**Happy exploring! 🚀**

Last updated: 2026-02-28
