# Contributing

> This project follows the [Zairakai Global Contributing Guide][handbook-contributing].  
> Please read it before contributing. The sections below document the workflow of this extension.

---

## Development Workflow

| Step | Command / Action | Description |
| :--- | :--- | :--- |
| **1. Install** | `npm install` | Install the dependencies and the files of `@zairakai/js-dev-tools` (configs, git hooks). |
| **2. Branch** | `git checkout -b feature/#TICKET-name` | Create a branch from `develop`. |
| **3. Code** | *(your IDE)* | Implement your change; `make build` makes `dist/<browser>/`, to load unpacked. |
| **4. Quality** | `make quality` and `make typecheck` | Run the quality gate and the type check. |
| **5. Test** | `make test` and `make e2e` | Run the unit tests, then the tests in a real browser (see the [HOWTO](HOWTO.md)). |
| **6. Commit** | `git commit -m "type(scope): #TICKET subject"` | Use the [Conventional Commits][git-rules] format. |
| **7. Push** | `git push origin feature/#TICKET-name` | Push and open a pull request to `develop`. |

---

## Quality Targets

| Command | Tool | Description |
| :--- | :--- | :--- |
| `make quality` | All | Full static analysis and formatting gate. |
| `make quality-fix` | All | Apply the fixes that the tools can make. |
| `make eslint` | ESLint | Run JS/TS static analysis. |
| `make prettier` | Prettier | Check code formatting. |
| `make stylelint` | Stylelint | Run SCSS/CSS static analysis. |
| `make knip` | Knip | Find unused files, exports and dependencies. |
| `make markdownlint` | Markdownlint | Validate Markdown documentation. |
| `make typecheck` | vue-tsc | Run the TypeScript type check. |
| `make test` | Vitest | Run the unit tests. |
| `make e2e` | Selenium, axe | Run the extension in a real browser, with the accessibility checks. |

---

[handbook-contributing]: https://gitlab.com/zairakai/handbook/-/blob/main/CONTRIBUTING.md
[git-rules]: https://gitlab.com/zairakai/handbook/-/blob/main/policies/git-rules.md
