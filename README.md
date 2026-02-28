# Fiber AI Technology Search - Full Stack Application

This is a Next.js TypeScript application that allows users to search over BuiltWith technology and company data.

## Project Overview

The application provides a powerful search interface to query companies based on:
- **Metadata**: Company name, domain, category, headquarters country
- **Technologies**: Find companies using specific technologies with AND/OR/NOT logic
- **Statistics**: Filter by total tech count and technologies per category

## Project Structure

```
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── filters/route.ts      # API endpoint for filter options
│   │   │   └── search/route.ts       # API endpoint for search queries
│   │   ├── page.tsx                  # Main page with search UI
│   │   ├── layout.tsx                # Root layout
│   │   └── globals.css               # Global styles
│   ├── components/
│   │   ├── SearchUI.tsx              # Search form component
│   │   └── SearchResultsTable.tsx    # Results display component
│   ├── lib/
│   │   ├── db/
│   │   │   ├── types.ts              # TypeScript types for database
│   │   │   └── connection.ts         # Database connection helper
│   │   ├── search/
│   │   │   └── searchEngine.ts       # Search logic and utilities
│   │   └── export.ts                 # CSV/JSON export utilities
│   └── setup.ts                      # Data preparation script
├── data/
│   └── data.db                       # SQLite database (auto-generated)
├── package.json                      # Dependencies
├── tsconfig.json                     # TypeScript configuration
└── tailwind.config.ts                # Tailwind CSS configuration
```

## Features Implemented

### Core Features
✅ **Company & Technology Search**: Full-text search on company metadata and technology names  
✅ **Advanced Filters**: 
- Filter by company name, domain, category, country
- Complex technology filters (include/exclude with AND/OR)
- Stats-based filtering (tech count ranges)

✅ **Typeahead Search**: Technology dropdown with instant search results  
✅ **Results Table**: Paginated display with sorting and company details  
✅ **Data Export**: Export results as CSV or JSON  
✅ **Responsive Design**: Mobile-friendly UI built with Tailwind CSS

### Data Model
- **Companies**: 6,689 companies with metadata (name, domain, location, industry)
- **Technologies**: 155 unique technologies with categories
- **Relationships**: 1,543 company-technology associations

## Getting Started

### Prerequisites
- Node.js 22+ (recommended)
- npm or pnpm package manager

### Installation & Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Prepare data** (downloads and indexes the BuiltWith dataset):
   ```bash
   npm run setup
   ```
   This script will:
   - Download the sample data from AWS S3
   - Create a SQLite database (`data/data.db`)
   - Index all companies and technologies

3. **Start the development server**:
   ```bash
   npm run dev
   ```
   The application will be available at `http://localhost:3000`

4. **Build for production**:
   ```bash
   npm run build
   npm start
   ```

## Usage

### Search Interface
1. **Metadata Filters**: Use text inputs and dropdowns to filter by company details
2. **Technology Selection**: 
   - Type in the technology search box to find techs (e.g., "React", "Stripe")
   - Click to add to "Include" list (must-have technologies)
   - Use checkbox to require ALL selected techs (AND) vs at least one (OR)
3. **Exclusions**: Add technologies the company should NOT use
4. **Stats**: Filter by minimum/maximum technology count

### API Endpoints

#### GET `/api/filters`
Returns available filter options for dropdowns
**Response**:
```json
{
  "success": true,
  "data": {
    "technologies": [{"id": 1, "name": "React", "category": "JavaScript"}],
    "categories": ["E-commerce", "SaaS"],
    "countries": ["US", "UK"]
  }
}
```

#### POST `/api/search`
Executes a search query
**Request Body**:
```json
{
  "filters": {
    "companyName": "",
    "category": "E-commerce",
    "includeTechnologies": ["Shopify", "Stripe"],
    "requireAllIncluded": true,
    "excludeTechnologies": ["Intercom"],
    "techCountMin": 2
  },
  "limit": 50,
  "offset": 0
}
```

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "domain": "example.com",
      "name": "Example Corp",
      "category": "E-commerce",
      "country": "US",
      "techCount": 15,
      "technologies": [{"id": 1, "name": "Shopify", "category": "E-commerce"}]
    }
  ],
  "total": 150,
  "page": 1,
  "pageSize": 50,
  "totalPages": 3
}
```

## Technology Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **Backend**: Next.js 14 App Router, API Routes
- **Database**: SQLite with raw SQL queries
- **Build Tool**: Webpack (Next.js)
- **Package Manager**: pnpm

## Data Files

The application uses three main data files (automatically downloaded during setup):
1. **metaData.sample.json**: Company information (6,689 records)
2. **techData.sample.json**: Company-technology mappings (1,543 links)
3. **techIndex.sample.json**: Technology definitions (155 records)

## Database Schema

### Companies Table
```sql
CREATE TABLE companies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  domain TEXT NOT NULL UNIQUE,
  name TEXT,
  phoneNumber TEXT,
  city TEXT,
  state TEXT,
  country TEXT,
  zip TEXT,
  category TEXT,
  techCount INTEGER DEFAULT 0
)
```

### Technologies Table
```sql
CREATE TABLE technologies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  description TEXT,
  link TEXT,
  parent TEXT
)
```

### Company_Technologies Table
```sql
CREATE TABLE company_technologies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  companyId INTEGER NOT NULL REFERENCES companies(id),
  technologyId INTEGER NOT NULL REFERENCES technologies(id),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
```

## Search Examples

### Example 1: Companies using Shopify OR Stripe but NOT Intercom
- Include Technologies: [Shopify, Stripe]
- Require ALL: unchecked (OR logic)
- Exclude Technologies: [Intercom]

### Example 2: Travel companies in the UK
- Category: Travel
- Country: UK

### Example 3: Companies with 2+ technologies in Advertising
- Tech Count Min: 2
- (Filtered technologies would need to be from Advertising category)

## Performance Optimizations

- **Batch Inserts**: Data loading uses batched inserts to handle large datasets
- **Pagination**: Results are paginated (50 per page by default)
- **Efficient Queries**: SQL queries use proper indexing and filtering
- **Client-side Rendering**: Dynamic components use React hooks for responsiveness

## Troubleshooting

### "Cannot find database" error
- Make sure you've run `npm run setup` first
- Verify `data/data.db` exists and contains data

### Slow search queries
- Ensure database has proper indexes (automatically created during setup)
- Check database file size is reasonable (~696KB)
- Try reducing filter complexity

### Build errors
- Delete `.next` folder and rebuild: `rm -rf .next && npm run build`
- Clear pnpm cache: `pnpm store prune`
- Reinstall dependencies: `rm -rf node_modules && pnpm install`

## Code Quality

- **TypeScript**: Full type safety across the application
- **Component Architecture**: Reusable, well-organized React components
- **Error Handling**: Graceful error handling in API routes
- **Code Comments**: Clear documentation of complex logic

## Future Enhancement Ideas

- Add user authentication & saved searches
- Implement natural language search with AI
- Add more export formats (PDF, Excel)
- User search history and bookmarks
- Advanced filtering by tech subcategories
- API documentation with Swagger/OpenAPI
- Unit and integration tests
- Performance monitoring and analytics

## Development Notes

- The application uses Next.js 14's App Router for modern React patterns
- SQLite is chosen for simplicity and local deployment (no external DB required)
- All timestamps and metadata are UTC
- Search queries use parameterized statements to prevent SQL injection

## Submission

This project was built as part of the Fiber AI interview challenge. All code follows Next.js best practices and includes comprehensive error handling.

- **GitHub Repository**: [Your repository URL]
- **Submission Date**: February 28, 2026
- **Candidate**: [Your Name] (GitHub: [Your Username])

## Support

For issues or questions about this implementation, please refer to the Fiber AI hiring team.
