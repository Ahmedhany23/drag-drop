# Frontend

The browser client is written in TypeScript and styled with Sass. For the full project overview, feature list, backend setup, environment variables, and screenshot notes, see the [repository README](../README.md).

## Preview and screenshot

Run `npm install` and `npm run dev`, then open `http://localhost:3000/dashboard.html?demo=1` to preview the existing board with in-memory sample data. This mode does not call the backend; its changes reset when the page reloads.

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

The development server serves the frontend directory; TypeScript and Sass compile into `dist/`.
