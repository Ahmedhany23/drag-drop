# Frontend

The browser client is written in TypeScript and styled with Sass. For the full project overview, feature list, backend setup, environment variables, and screenshot notes, see the [repository README](../README.md).

## Screenshot

![Task board with sample tasks in To do, In progress, and Done](docs/screenshots/board.png)

## Frontend commands

Install dependencies:

```bash
npm install
```

Start the static server and TypeScript/Sass watch processes:

```bash
npm run dev
```

Build the stylesheet once:

```bash
npm run sass:build
```

The development server serves `dist/`. The HTML entry pages and templates expected by the TypeScript components are not currently tracked in the repository.
