# Contributing to perfmon

Thank you for your interest in contributing to perfmon!

## Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/<your-username>/perfmon-lite.git`
3. Install Go 1.26+ and the tools listed in the Makefile
4. Run `make dev` to verify the project builds and runs in mock mode

## Development Workflow

```bash
make build      # Build the binary
make mock       # Run with simulated telemetry
make test       # Run all tests
make lint       # Run golangci-lint (or go vet)
make fmt        # Format all Go code
```

## Coding Standards

- Follow standard Go idioms and [Effective Go](https://go.dev/doc/effective_go)
- Use existing patterns and conventions in the codebase
- Avoid adding unnecessary dependencies
- Keep functions focused and reasonably sized
- Use meaningful variable and function names

## Testing

- All new functionality must include tests
- Run `make test` before submitting (tests must pass)
- Run `make lint` (zero warnings required)
- Integration tests requiring ADB use the `adb_test` build tag

## Commit Messages

Use [conventional commits](https://www.conventionalcommits.org/):

```
feat: add --channel flag for release channel selection
fix: resolve crash on empty device list
docs: update CLI reference with channel examples
chore: bump GoReleaser to v2
test: add export format picker tests
refactor: extract config into internal/config package
```

## Pull Request Process

1. Ensure your branch is based on `main`
2. Run `make test` and `make lint` — both must pass
3. Update documentation (CLI reference, README, etc.) if your change affects behavior
4. Submit a PR with a clear description of the change
5. A maintainer will review your PR; address any feedback

## Code of Conduct

Be respectful and constructive. We're all here to make perfmon better.
