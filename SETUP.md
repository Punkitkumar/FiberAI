# Build & Run Instructions

## Quick Start (Recommended)

```bash
# Install dependencies
npm install

# Prepare the database (one-time setup)
npm run setup

# Start the development server
npm run dev
```

The application will be available at `http://localhost:3000` (or the next available port if 3000 is in use).

## API Testing

### Test Filters Endpoint
```bash
curl http://localhost:3000/api/filters
```

### Test Search Endpoint
```bash
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -d '{
    "filters": {
      "companyName": ""
    },
    "limit": 10,
    "offset": 0
  }'
```

## Database Setup

The setup process will:
1. Download the BuiltWith sample data from AWS S3 (~200KB)
2. Unzip and parse the JSON files
3. Create a SQLite database with 3 tables:
   - `companies` (6,689 records)
   - `technologies` (155 records)
   - `company_technologies` (1,543 relationships)

Database location: `./data/data.db`

## Troubleshooting

### Port Already in Use
The dev server will automatically try the next available port if 3000 is busy. Check the output to see which port it's running on.

### Database Errors
- Delete the database and re-run setup: `rm data/data.db && npm run setup`
- Ensure you have write permissions in the `data/` directory

### Dependencies Issues
- Clear cache and reinstall: `rm -rf node_modules && pnpm install`
- Or with npm: `rm -rf node_modules && npm install`

### Build Issues
- Clean the Next.js build: `rm -rf .next && npm run build`
- Check Node.js version: `node --version` (should be 22+)

## Development

### File Structure
```
src/
├── app/
│   ├── api/
│   │   ├── filters/route.ts       # Get available filter options
│   │   └── search/route.ts        # Execute search queries
│   ├── page.tsx                   # Main page
│   ├── layout.tsx                 # Root layout
│   └── globals.css                # Global styles
├── components/
│   ├── SearchUI.tsx               # Search form
│   └── SearchResultsTable.tsx     # Results display
├── lib/
│   ├── db/
│   │   ├── types.ts               # Database type definitions
│   │   └── connection.ts          # DB connection helper
│   ├── search/
│   │   └── searchEngine.ts        # Search logic
│   └── export.ts                  # CSV/JSON export
└── setup.ts                       # Data setup script
```

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server  
- `npm run setup` - Initialize database
- `npm run lint` - Run ESLint

## Production Deployment

```bash
npm install
npm run setup
npm run build
npm start
```

The production server will run on port 3000 by default.

## Environment

- Node.js: 22.x (LTS recommended)
- npm/pnpm: Latest
- OS: Linux, macOS, or Windows
