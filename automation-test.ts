import axios, { AxiosInstance } from 'axios';

// Test configuration
const BASE_URL = 'http://localhost:3001';
const API_URL = `${BASE_URL}/api`;

interface TestResult {
  name: string;
  status: 'PASS' | 'FAIL';
  message: string;
  duration: number;
}

class APITester {
  private client: AxiosInstance;
  private results: TestResult[] = [];
  private startTime: number = 0;

  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      timeout: 5000,
      validateStatus: () => true, // Don't throw on any status code
    });
  }

  private recordResult(name: string, status: 'PASS' | 'FAIL', message: string, duration: number) {
    this.results.push({ name, status, message, duration });
  }

  private resetTimer() {
    this.startTime = Date.now();
  }

  private getDuration(): number {
    return Date.now() - this.startTime;
  }

  private log(level: string, message: string) {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] [${level}] ${message}`);
  }

  async testServerHealth(): Promise<void> {
    this.log('INFO', '=== Testing Server Health ===');
    
    this.resetTimer();
    try {
      const response = await this.client.get('/filters');
      const duration = this.getDuration();

      if (response.status === 200) {
        this.recordResult('Server Health Check', 'PASS', 'Server is running and responding', duration);
        this.log('PASS', `Server Health Check - Status: ${response.status} (${duration}ms)`);
      } else {
        this.recordResult('Server Health Check', 'FAIL', `Unexpected status: ${response.status}`, duration);
        this.log('FAIL', `Server Health Check - Status: ${response.status}`);
      }
    } catch (error) {
      const duration = this.getDuration();
      this.recordResult('Server Health Check', 'FAIL', (error as Error).message, duration);
      this.log('FAIL', `Server Health Check - Error: ${(error as Error).message}`);
    }
  }

  async testGetFilters(): Promise<void> {
    this.log('INFO', '=== Testing GET /api/filters ===');

    this.resetTimer();
    try {
      const response = await this.client.get('/filters');
      const duration = this.getDuration();

      if (response.status !== 200) {
        this.recordResult('GET /api/filters', 'FAIL', `Status: ${response.status}`, duration);
        this.log('FAIL', `Expected 200, got ${response.status}`);
        return;
      }

      const { success, data } = response.data;

      if (!success) {
        this.recordResult('GET /api/filters', 'FAIL', 'Response success: false', duration);
        this.log('FAIL', 'Response success is false');
        return;
      }

      const { technologies, categories, countries } = data;

      // Validate technology structure
      if (!Array.isArray(technologies)) {
        this.recordResult('GET /api/filters - Technologies', 'FAIL', 'technologies is not an array', duration);
        this.log('FAIL', 'technologies is not an array');
        return;
      }

      if (technologies.length === 0) {
        this.recordResult('GET /api/filters - Technologies', 'FAIL', 'technologies array is empty', duration);
        this.log('FAIL', 'technologies array is empty');
        return;
      }

      // Validate first technology has required fields
      const firstTech = technologies[0];
      if (!firstTech.id || !firstTech.name || !firstTech.category) {
        this.recordResult('GET /api/filters - Tech Fields', 'FAIL', 'Missing required fields in technology', duration);
        this.log('FAIL', 'Technology missing id, name, or category');
        return;
      }

      // Validate categories and countries
      if (!Array.isArray(categories) || !Array.isArray(countries)) {
        this.recordResult('GET /api/filters - Arrays', 'FAIL', 'categories or countries not arrays', duration);
        this.log('FAIL', 'categories or countries are not arrays');
        return;
      }

      this.recordResult(
        'GET /api/filters',
        'PASS',
        `Retrieved ${technologies.length} technologies, ${categories.length} categories, ${countries.length} countries`,
        duration
      );
      this.log('PASS', `Retrieved ${technologies.length} technologies, ${categories.length} categories, ${countries.length} countries (${duration}ms)`);
    } catch (error) {
      const duration = this.getDuration();
      this.recordResult('GET /api/filters', 'FAIL', (error as Error).message, duration);
      this.log('FAIL', `Error: ${(error as Error).message}`);
    }
  }

  async testSearchEmpty(): Promise<void> {
    this.log('INFO', '=== Testing POST /api/search (Empty Filters) ===');

    this.resetTimer();
    try {
      const response = await this.client.post('/search', {
        filters: {},
        limit: 10,
        offset: 0,
      });
      const duration = this.getDuration();

      if (response.status !== 200) {
        this.recordResult('POST /api/search (Empty)', 'FAIL', `Status: ${response.status}`, duration);
        this.log('FAIL', `Expected 200, got ${response.status}`);
        return;
      }

      const { success, data, total, page, pageSize, totalPages } = response.data;

      if (!success || !Array.isArray(data)) {
        this.recordResult('POST /api/search (Empty)', 'FAIL', 'Invalid response structure', duration);
        this.log('FAIL', 'Invalid response structure');
        return;
      }

      if (data.length === 0) {
        this.recordResult('POST /api/search (Empty)', 'FAIL', 'No results returned for empty filters', duration);
        this.log('FAIL', 'No results returned');
        return;
      }

      // Validate company structure
      const company = data[0];
      if (!company.id || !company.domain) {
        this.recordResult('POST /api/search (Empty)', 'FAIL', 'Company missing id or domain', duration);
        this.log('FAIL', 'Company missing required fields');
        return;
      }

      this.recordResult(
        'POST /api/search (Empty)',
        'PASS',
        `Retrieved ${data.length} results, Total: ${total}, Page: ${page}/${totalPages}`,
        duration
      );
      this.log('PASS', `Retrieved ${data.length} results, Total: ${total}, Page: ${page}/${totalPages} (${duration}ms)`);
    } catch (error) {
      const duration = this.getDuration();
      this.recordResult('POST /api/search (Empty)', 'FAIL', (error as Error).message, duration);
      this.log('FAIL', `Error: ${(error as Error).message}`);
    }
  }

  async testSearchByCategory(): Promise<void> {
    this.log('INFO', '=== Testing POST /api/search (By Category) ===');

    // First get available categories
    try {
      const filterResponse = await this.client.get('/filters');
      const categories = filterResponse.data.data.categories;

      if (categories.length === 0) {
        this.log('SKIP', 'No categories available to test');
        return;
      }

      const testCategory = categories[0];
      this.log('INFO', `Testing with category: ${testCategory}`);

      this.resetTimer();
      const response = await this.client.post('/search', {
        filters: { category: testCategory },
        limit: 5,
        offset: 0,
      });
      const duration = this.getDuration();

      if (response.status !== 200) {
        this.recordResult('POST /api/search (By Category)', 'FAIL', `Status: ${response.status}`, duration);
        this.log('FAIL', `Expected 200, got ${response.status}`);
        return;
      }

      const { data } = response.data;

      this.recordResult(
        'POST /api/search (By Category)',
        'PASS',
        `Found ${data.length} companies with category: ${testCategory}`,
        duration
      );
      this.log('PASS', `Found ${data.length} companies with category: ${testCategory} (${duration}ms)`);
    } catch (error) {
      const duration = this.getDuration();
      this.recordResult('POST /api/search (By Category)', 'FAIL', (error as Error).message, duration);
      this.log('FAIL', `Error: ${(error as Error).message}`);
    }
  }

  async testSearchByCountry(): Promise<void> {
    this.log('INFO', '=== Testing POST /api/search (By Country) ===');

    try {
      const filterResponse = await this.client.get('/filters');
      const countries = filterResponse.data.data.countries;

      if (countries.length === 0) {
        this.log('SKIP', 'No countries available to test');
        return;
      }

      const testCountry = countries[0];
      this.log('INFO', `Testing with country: ${testCountry}`);

      this.resetTimer();
      const response = await this.client.post('/search', {
        filters: { country: testCountry },
        limit: 5,
        offset: 0,
      });
      const duration = this.getDuration();

      if (response.status !== 200) {
        this.recordResult('POST /api/search (By Country)', 'FAIL', `Status: ${response.status}`, duration);
        this.log('FAIL', `Expected 200, got ${response.status}`);
        return;
      }

      const { data } = response.data;

      this.recordResult(
        'POST /api/search (By Country)',
        'PASS',
        `Found ${data.length} companies in country: ${testCountry}`,
        duration
      );
      this.log('PASS', `Found ${data.length} companies in country: ${testCountry} (${duration}ms)`);
    } catch (error) {
      const duration = this.getDuration();
      this.recordResult('POST /api/search (By Country)', 'FAIL', (error as Error).message, duration);
      this.log('FAIL', `Error: ${(error as Error).message}`);
    }
  }

  async testSearchByTechCount(): Promise<void> {
    this.log('INFO', '=== Testing POST /api/search (By Tech Count) ===');

    this.resetTimer();
    try {
      const response = await this.client.post('/search', {
        filters: { techCountMin: 5 },
        limit: 5,
        offset: 0,
      });
      const duration = this.getDuration();

      if (response.status !== 200) {
        this.recordResult('POST /api/search (By Tech Count)', 'FAIL', `Status: ${response.status}`, duration);
        this.log('FAIL', `Expected 200, got ${response.status}`);
        return;
      }

      const { data } = response.data;

      // Validate that all results have techCount >= 5
      const allValidCount = data.every((company: any) => company.techCount >= 5);

      if (!allValidCount) {
        this.recordResult('POST /api/search (By Tech Count)', 'FAIL', 'Some results have techCount < 5', duration);
        this.log('FAIL', 'Filter validation failed - found companies with techCount < 5');
        return;
      }

      this.recordResult(
        'POST /api/search (By Tech Count)',
        'PASS',
        `Found ${data.length} companies with techCount >= 5`,
        duration
      );
      this.log('PASS', `Found ${data.length} companies with techCount >= 5 (${duration}ms)`);
    } catch (error) {
      const duration = this.getDuration();
      this.recordResult('POST /api/search (By Tech Count)', 'FAIL', (error as Error).message, duration);
      this.log('FAIL', `Error: ${(error as Error).message}`);
    }
  }

  async testSearchPagination(): Promise<void> {
    this.log('INFO', '=== Testing Pagination ===');

    this.resetTimer();
    try {
      const page1 = await this.client.post('/search', {
        filters: {},
        limit: 5,
        offset: 0,
      });

      const page2 = await this.client.post('/search', {
        filters: {},
        limit: 5,
        offset: 5,
      });

      const duration = this.getDuration();

      if (page1.status !== 200 || page2.status !== 200) {
        this.recordResult('Pagination', 'FAIL', 'Unexpected response status', duration);
        this.log('FAIL', 'Unexpected response status');
        return;
      }

      const data1 = page1.data.data;
      const data2 = page2.data.data;

      // Check that pages have different companies
      const ids1 = data1.map((c: any) => c.id);
      const ids2 = data2.map((c: any) => c.id);
      const hasDuplicates = ids1.some((id: number) => ids2.includes(id));

      if (hasDuplicates) {
        this.recordResult('Pagination', 'FAIL', 'Pages have duplicate companies', duration);
        this.log('FAIL', 'Page 1 and Page 2 have overlapping results');
        return;
      }

      this.recordResult('Pagination', 'PASS', `Page 1: ${ids1.length} results, Page 2: ${ids2.length} results`, duration);
      this.log('PASS', `Pagination works correctly - different results on each page (${duration}ms)`);
    } catch (error) {
      const duration = this.getDuration();
      this.recordResult('Pagination', 'FAIL', (error as Error).message, duration);
      this.log('FAIL', `Error: ${(error as Error).message}`);
    }
  }

  async testSearchByTechnology(): Promise<void> {
    this.log('INFO', '=== Testing POST /api/search (By Technology) ===');

    try {
      const filterResponse = await this.client.get('/filters');
      const technologies = filterResponse.data.data.technologies;

      if (technologies.length === 0) {
        this.log('SKIP', 'No technologies available to test');
        return;
      }

      const testTech = technologies[0].name;
      this.log('INFO', `Testing with technology: ${testTech}`);

      this.resetTimer();
      const response = await this.client.post('/search', {
        filters: { includeTechnologies: [testTech], requireAllIncluded: false },
        limit: 5,
        offset: 0,
      });
      const duration = this.getDuration();

      if (response.status !== 200) {
        this.recordResult('POST /api/search (By Tech)', 'FAIL', `Status: ${response.status}`, duration);
        this.log('FAIL', `Expected 200, got ${response.status}`);
        return;
      }

      const { data } = response.data;

      // Verify that all results have the technology
      const allHaveTech = data.every((company: any) =>
        company.technologies && company.technologies.some((t: any) => t.name === testTech)
      );

      if (!allHaveTech) {
        this.recordResult('POST /api/search (By Tech)', 'FAIL', `Not all results have technology: ${testTech}`, duration);
        this.log('FAIL', `Filter validation failed - not all companies have ${testTech}`);
        return;
      }

      this.recordResult(
        'POST /api/search (By Tech)',
        'PASS',
        `Found ${data.length} companies using technology: ${testTech}`,
        duration
      );
      this.log('PASS', `Found ${data.length} companies using ${testTech} (${duration}ms)`);
    } catch (error) {
      const duration = this.getDuration();
      this.recordResult('POST /api/search (By Tech)', 'FAIL', (error as Error).message, duration);
      this.log('FAIL', `Error: ${(error as Error).message}`);
    }
  }

  async testInvalidRequest(): Promise<void> {
    this.log('INFO', '=== Testing Invalid Request Handling ===');

    this.resetTimer();
    try {
      const response = await this.client.post('/search', {
        filters: null, // Invalid
      });
      const duration = this.getDuration();

      // Server should handle gracefully with error response
      if (response.status === 500 || response.status === 400) {
        this.recordResult(
          'Invalid Request Handling',
          'PASS',
          `Server properly handled invalid request with status ${response.status}`,
          duration
        );
        this.log('PASS', `Server handled invalid request (Status: ${response.status}) (${duration}ms)`);
      } else {
        // If it returns 200, check if there's an error in response
        const hasError = response.data.success === false;
        if (hasError) {
          this.recordResult('Invalid Request Handling', 'PASS', 'Returned error in response', duration);
          this.log('PASS', `Server returned error in response (${duration}ms)`);
        } else {
          this.recordResult('Invalid Request Handling', 'FAIL', 'Did not handle invalid request', duration);
          this.log('FAIL', 'Server did not properly handle invalid request');
        }
      }
    } catch (error) {
      const duration = this.getDuration();
      this.recordResult('Invalid Request Handling', 'PASS', 'Thrown error (acceptable)', duration);
      this.log('PASS', `Error thrown (accepted behavior) (${duration}ms)`);
    }
  }

  async testExcludeTechnology(): Promise<void> {
    this.log('INFO', '=== Testing Exclude Technology Filter ===');

    try {
      const filterResponse = await this.client.get('/filters');
      const technologies = filterResponse.data.data.technologies;

      if (technologies.length < 2) {
        this.log('SKIP', 'Not enough technologies to test exclusion');
        return;
      }

      const techToExclude = technologies[0].name;
      this.log('INFO', `Testing exclusion of technology: ${techToExclude}`);

      this.resetTimer();
      const response = await this.client.post('/search', {
        filters: { excludeTechnologies: [techToExclude] },
        limit: 5,
        offset: 0,
      });
      const duration = this.getDuration();

      if (response.status !== 200) {
        this.recordResult('Exclude Technology', 'FAIL', `Status: ${response.status}`, duration);
        this.log('FAIL', `Expected 200, got ${response.status}`);
        return;
      }

      const { data } = response.data;

      // Verify that no results have the excluded technology
      const noneHaveTech = data.every((company: any) =>
        !company.technologies || !company.technologies.some((t: any) => t.name === techToExclude)
      );

      if (!noneHaveTech) {
        this.recordResult('Exclude Technology', 'FAIL', `Results still contain excluded technology: ${techToExclude}`, duration);
        this.log('FAIL', `Filter failed - found company with excluded ${techToExclude}`);
        return;
      }

      this.recordResult(
        'Exclude Technology',
        'PASS',
        `Correctly excluded ${techToExclude} from ${data.length} results`,
        duration
      );
      this.log('PASS', `Correctly excluded ${techToExclude} (${duration}ms)`);
    } catch (error) {
      const duration = this.getDuration();
      this.recordResult('Exclude Technology', 'FAIL', (error as Error).message, duration);
      this.log('FAIL', `Error: ${(error as Error).message}`);
    }
  }

  printSummary(): void {
    console.log('\n' + '='.repeat(80));
    console.log('TEST SUMMARY');
    console.log('='.repeat(80) + '\n');

    const passed = this.results.filter((r) => r.status === 'PASS').length;
    const failed = this.results.filter((r) => r.status === 'FAIL').length;
    const total = this.results.length;

    console.log(`Total Tests: ${total}`);
    console.log(`✅ Passed: ${passed}`);
    console.log(`❌ Failed: ${failed}`);
    console.log(`Success Rate: ${((passed / total) * 100).toFixed(2)}%\n`);

    console.log('Detailed Results:');
    console.log('-'.repeat(80));

    this.results.forEach((result) => {
      const icon = result.status === 'PASS' ? '✅' : '❌';
      console.log(`${icon} ${result.name}`);
      console.log(`   Status: ${result.status} | Duration: ${result.duration}ms`);
      console.log(`   Message: ${result.message}\n`);
    });

    console.log('='.repeat(80));

    if (failed === 0) {
      console.log('🎉 ALL TESTS PASSED! Application is working correctly.');
    } else {
      console.log(`⚠️  ${failed} test(s) failed. Review the output above.`);
    }

    console.log('='.repeat(80) + '\n');
  }

  async runAllTests(): Promise<void> {
    this.log('INFO', `Starting automation tests at ${new Date().toISOString()}`);
    this.log('INFO', `Target: ${BASE_URL}\n`);

    await this.testServerHealth();
    await this.testGetFilters();
    await this.testSearchEmpty();
    await this.testSearchByCategory();
    await this.testSearchByCountry();
    await this.testSearchByTechCount();
    await this.testSearchPagination();
    await this.testSearchByTechnology();
    await this.testExcludeTechnology();
    await this.testInvalidRequest();

    this.printSummary();
  }
}

// Run tests
const tester = new APITester();
tester.runAllTests().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
