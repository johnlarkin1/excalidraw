# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Structure

Excalidraw is a **monorepo** with a clear separation between the core library and the application:

- **`packages/excalidraw/`** - Main React component library published to npm as `@excalidraw/excalidraw`
- **`excalidraw-app/`** - Full-featured web application (excalidraw.com) that uses the library
- **`packages/`** - Core packages: `@excalidraw/common`, `@excalidraw/element`, `@excalidraw/math`, `@excalidraw/utils`
- **`examples/`** - Integration examples (NextJS, browser script)

## Development Commands

```bash
# Development
yarn start                    # Start the app in development mode
yarn start:production        # Start the app in production mode
yarn start:example           # Build packages and start browser example

# Building
yarn build                   # Build the app
yarn build:packages          # Build all packages (common, math, element, excalidraw)
yarn build:app               # Build just the app
yarn build:preview           # Build app for preview

# Testing
yarn test                    # Run tests in watch mode
yarn test:app                # Run Vitest tests
yarn test:all                # Run all tests (typecheck, code, other, app)
yarn test:typecheck          # TypeScript type checking
yarn test:code               # ESLint with warnings as errors
yarn test:other              # Prettier check
yarn test:update             # Run all tests with snapshot updates
yarn test:coverage           # Run tests with coverage
yarn test:ui                 # Run tests with Vitest UI

# Linting & Formatting
yarn fix                     # Auto-fix formatting and linting issues
yarn fix:code                # Auto-fix ESLint issues
yarn fix:other               # Auto-fix Prettier formatting

# Maintenance
yarn clean-install           # Clean node_modules and reinstall
yarn rm:build                # Remove all build artifacts
yarn rm:node_modules         # Remove all node_modules
```

## Development Workflow

1. **Package Development**: Work in `packages/*` for editor features
2. **App Development**: Work in `excalidraw-app/` for app-specific features
3. **Testing**: Always run `yarn test:update` before committing
4. **Type Safety**: Use `yarn test:typecheck` to verify TypeScript

## Architecture Notes

### Monorepo Structure

- Uses Yarn workspaces for monorepo management
- Internal packages use path aliases (see `vitest.config.mts` and `tsconfig.json`)
- Build system uses esbuild for packages, Vite for the app
- TypeScript throughout with strict configuration

### Package Dependencies

- **@excalidraw/common** - Shared utilities, constants, types
- **@excalidraw/math** - Mathematical utilities (Point type, geometry)
- **@excalidraw/element** - Element manipulation, rendering, scene management
- **@excalidraw/utils** - Export utilities, shape helpers
- **@excalidraw/excalidraw** - Main React component library (depends on all above)

### Key Architectural Patterns

- **Jotai for State Management** - Uses Jotai atoms for reactive state
- **Component-driven Architecture** - Modular React components with clear boundaries
- **Canvas-based Rendering** - Custom canvas rendering with SVG export
- **Plugin System** - Extensible through various plugin interfaces

## Code Standards (from .github/copilot-instructions.md)

### TypeScript Guidelines

- Use TypeScript for all new code
- Prefer implementations without allocation for performance
- Trade RAM usage for less CPU cycles when possible
- Prefer immutable data (const, readonly)
- Use optional chaining (?.) and nullish coalescing (??) operators

### React Guidelines

- Use functional components with hooks
- Follow React hooks rules (no conditional hooks)
- Keep components small and focused
- Use CSS modules for component styling

### Naming Conventions

- PascalCase for component names, interfaces, and type aliases
- camelCase for variables, functions, and methods
- ALL_CAPS for constants

### Math Code

- Always use the Point type from `packages/math/src/types.ts` instead of `{ x, y }`
- Include `packages/math/src/types.ts` in context when writing math-related code

### Testing

- Always attempt to fix test issues
- Run `yarn test:app` after modifications to verify tests pass
