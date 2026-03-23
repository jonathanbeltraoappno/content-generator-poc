# Testing Guide

This project uses Jest and React Testing Library for testing.

## Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage report
npm run test:coverage
```

## Test Structure

```
__tests__/
├── api/                    # API route tests
│   └── variants/
│       └── regenerate.test.ts
├── actions/                # Server action tests
│   └── review-actions.test.ts
├── components/             # Component tests
│   └── content-preview-sheet.test.tsx
└── integration/            # Integration tests
    └── review-workflow.test.ts
```

## Test Categories

### Unit Tests

- **API Routes** (`__tests__/api/`): Test API endpoints in isolation
- **Server Actions** (`__tests__/actions/`): Test server-side form actions
- **Components** (`__tests__/components/`): Test React components with mocked dependencies

### Integration Tests

- **Workflow Tests** (`__tests__/integration/`): Test complete user workflows across multiple components and API calls

## Writing Tests

### API Route Tests

```typescript
/**
 * @jest-environment node
 */

import { POST } from "@/app/api/your-route/route";
import { NextRequest } from "next/server";

describe("/api/your-route", () => {
  it("should handle request", async () => {
    const req = new NextRequest("http://localhost:3000/api/your-route", {
      method: "POST",
      body: JSON.stringify({ data: "test" }),
    });

    const response = await POST(req);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data).toMatchObject({ success: true });
  });
});
```

### Component Tests

```typescript
import { render, screen, fireEvent } from "@testing-library/react";
import { YourComponent } from "@/components/your-component";

describe("YourComponent", () => {
  it("should render correctly", () => {
    render(<YourComponent prop="value" />);
    expect(screen.getByText("Expected Text")).toBeInTheDocument();
  });

  it("should handle user interaction", () => {
    const mockHandler = jest.fn();
    render(<YourComponent onAction={mockHandler} />);
    
    fireEvent.click(screen.getByRole("button"));
    expect(mockHandler).toHaveBeenCalled();
  });
});
```

### Mocking Supabase

```typescript
jest.mock("@/lib/supabase/server", () => ({
  createClient: jest.fn(),
}));

const mockCreateClient = require("@/lib/supabase/server").createClient;

// In your test:
mockCreateClient.mockResolvedValue({
  auth: {
    getUser: jest.fn().mockResolvedValue({
      data: { user: { id: "user-123" } },
      error: null,
    }),
  },
  from: jest.fn().mockReturnValue({
    select: jest.fn().mockReturnValue({
      eq: jest.fn().mockResolvedValue({ data: [], error: null }),
    }),
  }),
});
```

## Test Coverage

Our test suite covers:

1. **Authentication & Authorization**
   - User authentication checks
   - Access control for protected routes

2. **Review Workflow**
   - Variant status updates (pending → approved/rejected)
   - Review feedback and scoring
   - Review event logging

3. **Content Regeneration**
   - Regeneration API endpoint
   - Brand context integration
   - Feedback incorporation
   - n8n webhook communication

4. **UI Components**
   - ContentPreviewSheet with review forms
   - Review history display
   - Form validation and submission

5. **Error Handling**
   - Invalid requests
   - Missing authentication
   - External service failures (n8n)
   - Database errors

## Best Practices

1. **Test Isolation**: Each test should be independent and not rely on other tests
2. **Mock External Dependencies**: Mock Supabase, n8n, and other external services
3. **Test User Behavior**: Focus on testing what users do, not implementation details
4. **Use Descriptive Names**: Test names should clearly describe what they test
5. **Keep Tests Simple**: One assertion per test when possible
6. **Clean Up**: Use `beforeEach` and `afterEach` to reset mocks

## Continuous Integration

Tests are run automatically on:
- Pull request creation
- Push to main branch
- Before deployment

## Debugging Tests

```bash
# Run specific test file
npm test -- regenerate.test.ts

# Run tests matching pattern
npm test -- --testNamePattern="should handle"

# Run with verbose output
npm test -- --verbose

# Run in debug mode
node --inspect-brk node_modules/.bin/jest --runInBand
```

## Future Test Plans

- [ ] E2E tests with Playwright
- [ ] Visual regression tests
- [ ] Performance tests
- [ ] Load tests for API endpoints
- [ ] Accessibility tests
