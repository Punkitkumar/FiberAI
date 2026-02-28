# Automation Testing Guide

## Overview

The `automation-test.ts` file contains comprehensive automation tests for the Fiber AI Technology Search application. It tests all API endpoints, filters, pagination, and edge cases.

## Test Coverage

### 1. **Server Health Check**
   - Verifies the server is running and responding
   - Tests basic connectivity

### 2. **GET /api/filters**
   - Validates filter options endpoint
   - Checks technologies array structure
   - Verifies categories and countries arrays
   - Validates required fields (id, name, category)

### 3. **POST /api/search (Empty Filters)**
   - Tests search with no filters
   - Validates response structure
   - Ensures results are returned
   - Checks pagination metadata

### 4. **Search by Category**
   - Tests filtering by company category
   - Validates filter application

### 5. **Search by Country**
   - Tests filtering by country
   - Ensures correct results

### 6. **Search by Tech Count**
   - Tests minimum technology count filter
   - Validates all results match criteria

### 7. **Pagination**
   - Tests page 1 vs page 2
   - Ensures no duplicate results across pages
   - Validates offset and limit parameters

### 8. **Search by Technology**
   - Tests inclusion of specific technology
   - Validates all returned companies have the technology
   - Tests AND/OR logic

### 9. **Exclude Technology Filter**
   - Tests technology exclusion
   - Ensures no results contain excluded technology

### 10. **Invalid Request Handling**
   - Tests error handling with malformed requests
   - Validates graceful error responses

## How to Run Tests

### Run All Tests
```bash
npm test
```

### Expected Output
```
[2026-02-28T...] [INFO] Starting automation tests at 2026-02-28T...
[2026-02-28T...] [INFO] Target: http://localhost:3006

[2026-02-28T...] [INFO] === Testing Server Health ===
[2026-02-28T...] [PASS] Server Health Check - Status: 200 (45ms)

[2026-02-28T...] [INFO] === Testing GET /api/filters ===
[2026-02-28T...] [PASS] Retrieved 155 technologies, 12 categories, 45 countries (102ms)

... (more tests)

================================================================================
TEST SUMMARY
================================================================================

Total Tests: 10
✅ Passed: 10
❌ Failed: 0
Success Rate: 100.00%

Detailed Results:
────────────────────────────────────────────────────────────────────────────────
✅ Server Health Check
   Status: PASS | Duration: 45ms
   Message: Server is running and responding

... (detailed results for all tests)

===============================================================================
🎉 ALL TESTS PASSED! Application is working correctly.
================================================================================
```

## Test Metrics Reported

Each test reports:
- **Name**: Test identifier
- **Status**: PASS or FAIL
- **Duration**: Response time in milliseconds
- **Message**: Details about the test result

## Prerequisites

1. **Server Running**: The dev server must be running on `http://localhost:3006` (or update the BASE_URL in the test file)
   ```bash
   npm run dev
   ```

2. **Database Initialized**: Run setup if not already done
   ```bash
   npm run setup
   ```

3. **Dependencies**: axios is already included in package.json

## Running Tests While Server is Active

Open a new terminal and run:
```bash
npm test
```

The tests will run against the live server without interfering with normal operation.

## Test Results Interpretation

### ✅ PASS Results
- API is responding correctly
- Response structure is valid
- Filter logic is working
- Data is being returned properly

### ❌ FAIL Results
- Server issues
- API response errors
- Invalid data structure
- Filter logic problems
- Database connectivity issues

## Common Test Failures & Solutions

| Failure | Cause | Solution |
|---------|-------|----------|
| Server Health Check FAIL | Server not running | Run `npm run dev` |
| GET /api/filters FAIL | Empty filter options | Re-run `npm run setup` |
| Search tests FAIL | No matching data | Check database is populated |
| Pagination FAIL | Offset/limit logic error | Check API search logic |
| Technology filter FAIL | Technology not in results | Verify database relationships |

## Customizing Tests

### Change Server Port
Edit the `BASE_URL` at the top of `automation-test.ts`:
```typescript
const BASE_URL = 'http://localhost:3006'; // Change port here
```

### Add New Tests
Add a new async method to the `APITester` class:
```typescript
async testNewFeature(): Promise<void> {
  this.log('INFO', '=== Testing New Feature ===');
  
  this.resetTimer();
  try {
    // Your test code here
    const response = await this.client.post('/your-endpoint', {
      /* payload */
    });
    const duration = this.getDuration();
    
    if (response.status === 200) {
      this.recordResult('New Feature', 'PASS', 'Expected result', duration);
    }
  } catch (error) {
    this.recordResult('New Feature', 'FAIL', (error as Error).message, 0);
  }
}
```

Then add it to `runAllTests()`:
```typescript
async runAllTests(): Promise<void> {
  // ... existing tests
  await this.testNewFeature();
  this.printSummary();
}
```

## Test Performance

Typical test suite performance:
- Total runtime: 5-10 seconds
- Average test duration: 50-200ms per test
- Server response time: 8-50ms (most requests < 20ms)

## Debugging Failed Tests

1. **Check server logs** for error messages
   ```bash
   # In the dev terminal, look for error messages
   ```

2. **Verify database is populated**
   ```bash
   node verify-db.js
   ```

3. **Test API manually**
   ```bash
   curl http://localhost:3006/api/filters
   curl -X POST http://localhost:3006/api/search \
     -H "Content-Type: application/json" \
     -d '{"filters": {}, "limit": 10, "offset": 0}'
   ```

4. **Check response structure**
   - All API responses should have `success` field
   - Search responses should have `data`, `total`, `page`, `totalPages`
   - Filter responses should have `technologies`, `categories`, `countries` arrays

## CI/CD Integration

To integrate into CI/CD pipeline:

```bash
#!/bin/bash
# Start server in background
npm run dev > /tmp/server.log 2>&1 &
SERVER_PID=$!

# Wait for server to start
sleep 5

# Run tests
npm test

# Capture exit code
TEST_EXIT=$?

# Kill server
kill $SERVER_PID

# Exit with test result
exit $TEST_EXIT
```

## Notes

- Tests are stateless and can run in any order
- Each test is independent and doesn't affect others
- No data is modified by tests (read-only)
- Tests use the existing database without modifications

## Success Criteria

✅ **All tests passing** = Application is working correctly
✅ **Response times < 100ms** = Performance is acceptable
✅ **No error logs** = No exceptions or errors occurred
✅ **All filters working** = Search functionality is complete
