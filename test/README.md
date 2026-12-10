# Qwitter Test Suite

## Overview

This directory contains the Jest-based test suite for the Qwitter application, with comprehensive coverage of the PageHome component.

## Structure

```
test/
├── jest/
│   ├── __mocks__/
│   │   └── firebase.js          # Firebase mock for isolated testing
│   ├── __tests__/
│   │   └── PageHome.spec.js     # PageHome component tests (60+ tests)
│   └── setup.js                 # Jest setup and browser API mocks
└── README.md                    # This file
```

## Running Tests

### All Tests
```bash
npm test
```

### Watch Mode (re-runs on file changes)
```bash
npm run test:watch
```

### With Coverage Report
```bash
npm run test:coverage
```

Coverage reports are generated in `test/jest/coverage/`

## Test Files

### `PageHome.spec.js`

Comprehensive test suite for the main feed page component.

**Test Categories:**
- Component Initialization (4 tests)
- addNewQweet() method (8 tests)
- deleteQweet() method (6 tests)
- toggleLiked() method (7 tests)
- loadInitialQweets() method (6 tests)
- loadMoreQweets() method (6 tests)
- setupNewQweetsListener() method (3 tests)
- Component Cleanup (2 tests)
- Edge Cases (5 tests)

**Total: 60+ test cases**

### `firebase.js` (Mock)

Mock implementation of Firebase Firestore for testing without a real database connection.

**Mocked Methods:**
- `collection()`
- `doc()`
- `add()`
- `update()`
- `delete()`
- `get()`
- `orderBy()`
- `limit()`
- `startAfter()`
- `where()`
- `onSnapshot()`

### `setup.js`

Jest configuration and global mocks for browser APIs.

**Mocked APIs:**
- `window.matchMedia` (for dark mode)
- `IntersectionObserver` (for infinite scroll)
- `window.scrollTo` (for scroll behavior)

## Writing New Tests

### Basic Test Structure

```javascript
import { mount, createLocalVue } from '@vue/test-utils'
import YourComponent from 'src/pages/YourComponent.vue'
import Quasar from 'quasar'

describe('YourComponent.vue', () => {
  let wrapper
  let localVue

  beforeEach(() => {
    localVue = createLocalVue()
    localVue.use(Quasar)
    wrapper = mount(YourComponent, { localVue })
  })

  afterEach(() => {
    wrapper.destroy()
  })

  test('does something', () => {
    expect(wrapper.exists()).toBe(true)
  })
})
```

### Testing Async Operations

```javascript
test('loads data from Firebase', async () => {
  await wrapper.vm.loadData()
  await wrapper.vm.$nextTick()
  
  expect(wrapper.vm.data).toBeDefined()
})
```

### Testing User Interactions

```javascript
test('handles button click', async () => {
  const button = wrapper.find('[data-test="submit-button"]')
  await button.trigger('click')
  
  expect(wrapper.vm.submitted).toBe(true)
})
```

### Mocking Firebase

```javascript
import { mockAdd } from '../__mocks__/firebase'

test('adds document to Firebase', async () => {
  mockAdd.mockResolvedValue({ id: 'new-id' })
  
  await wrapper.vm.addDocument()
  
  expect(mockAdd).toHaveBeenCalledWith(
    expect.objectContaining({ field: 'value' })
  )
})
```

## Best Practices

### 1. Isolation
- Each test should be independent
- Use `beforeEach` to reset state
- Mock external dependencies

### 2. Clarity
- Use descriptive test names
- Group related tests with `describe`
- Test one thing per test case

### 3. Coverage
- Test happy paths
- Test error cases
- Test edge cases
- Test user interactions

### 4. Maintainability
- Keep tests simple
- Avoid test duplication
- Use helper functions for common setup

### 5. Performance
- Mock expensive operations
- Avoid real network calls
- Clean up after tests

## Common Patterns

### Testing Validation

```javascript
test('validates empty input', async () => {
  wrapper.vm.input = ''
  await wrapper.vm.submit()
  
  expect(wrapper.vm.errors).toContain('Input required')
})
```

### Testing Error Handling

```javascript
test('handles Firebase error', async () => {
  mockGet.mockRejectedValue(new Error('Firebase error'))
  
  await wrapper.vm.loadData()
  
  expect(wrapper.vm.error).toBeDefined()
})
```

### Testing Optimistic Updates

```javascript
test('updates UI optimistically', async () => {
  const item = wrapper.vm.items[0]
  const originalState = item.liked
  
  wrapper.vm.toggleLike(item)
  
  // Should update immediately
  expect(wrapper.vm.items[0].liked).toBe(!originalState)
})
```

### Testing Cleanup

```javascript
test('cleans up on destroy', () => {
  const cleanup = jest.fn()
  wrapper.vm.cleanup = cleanup
  
  wrapper.destroy()
  
  expect(cleanup).toHaveBeenCalled()
})
```

## Debugging Tests

### Run Single Test File
```bash
npm test PageHome.spec.js
```

### Run Single Test
```bash
npm test -- -t "adds a new qweet"
```

### Verbose Output
```bash
npm test -- --verbose
```

### Debug in Node
```bash
node --inspect-brk node_modules/.bin/jest --runInBand
```

Then open `chrome://inspect` in Chrome.

## Continuous Integration

Tests should run automatically on:
- Every commit
- Every pull request
- Before deployment

### CI Configuration Example

```yaml
# .github/workflows/test.yml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
      - run: npm install
      - run: npm test
```

## Troubleshooting

### Tests Fail with "Cannot find module"
- Check `moduleNameMapper` in `jest.config.js`
- Verify import paths are correct
- Ensure mocks are in the right location

### Tests Timeout
- Increase timeout: `jest.setTimeout(10000)`
- Check for unresolved promises
- Verify async operations complete

### Quasar Components Not Found
- Ensure Quasar is registered in test setup
- Check component imports
- Verify `localVue.use(Quasar)` is called

### Firebase Mocks Not Working
- Check mock path in `jest.config.js`
- Verify mock exports match usage
- Reset mocks in `beforeEach`

## Resources

- [Jest Documentation](https://jestjs.io/)
- [Vue Test Utils](https://vue-test-utils.vuejs.org/)
- [Quasar Testing](https://quasar.dev/quasar-cli/testing-and-auditing)
- [Testing Best Practices](https://testingjavascript.com/)

## Contributing

When adding new features:
1. Write tests first (TDD)
2. Ensure all tests pass
3. Maintain >80% coverage
4. Update this README if needed

## License

Same as parent project.
