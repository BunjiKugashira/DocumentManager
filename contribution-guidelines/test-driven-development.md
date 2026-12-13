# Test-Driven Development Guideline

This guideline is mandatory for all contributions, whether created by people
or AI agents.

## Development cycle

Develop project behavior test-first:

1. Define the necessary interfaces and empty method stubs.
2. Write tests for the desired behavior, including relevant edge cases.
3. Run the tests and verify that they fail because the behavior is not yet
   implemented. An AI agent must explicitly report this result to the
   developer before implementation, listing exactly what each test checks and
   how it follows from the stated domain requirements.
4. Implement the behavior.
5. Run the tests again and verify that they pass.

An unrelated setup, compilation, or infrastructure failure does not establish
the expected failure in step 3. Resolve it and run the tests again. If the
expected failure or passing result cannot be established, report the blocker
instead of claiming that the step succeeded.

## Unit and integration tests

Use both unit tests and integration tests. Integration tests should exercise
behavior through the external interface whenever possible, or through the
first testable entry point below it.

For example, test an API through API requests and responses. Test a user
interface by emulating button interactions and checking the resulting HTML.
