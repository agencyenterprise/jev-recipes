# Build with a coding assistant

A coding assistant is an AI tool that reads and edits code in your project, such as Claude Code, Cursor or GitHub Copilot. This guide explains how to give an assistant the information it needs to add a jev-recipes decision to your application correctly. You do not need an API key to follow it, because every step below works offline.

## 1. Install the package

Install jev-recipes in your project first. The package includes a command-line tool that lists every recipe and describes its inputs and results. Your assistant can run this tool to look up the recipe instead of guessing.

```sh
npm install jev-recipes
```

## 2. Describe the task to your assistant

Copy the following prompt into your coding assistant and adjust the task in the first sentence:

> Use jev-recipes to route incoming support tickets in this project. Inspect the installed catalog and route schema first. Preserve our framework and provider setup. Show ready, review, and provider-failure paths with offline fixtures. Keep dispatch and permissions in application code. Explain any live calls before running them.

Each instruction in the prompt has a purpose:

| Instruction                                       | Why it matters                                                                                                                     |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Inspect the installed catalog and schema first    | The assistant reads the real inputs and results of the version you installed instead of relying on memory.                         |
| Preserve our framework and provider setup         | The assistant adds the decision to your existing code instead of restructuring it.                                                 |
| Show ready, review and provider-failure paths     | Every recipe can return a confident result (`ready`), an uncertain result (`review`) or an error. Your code must handle all three. |
| Use offline fixtures                              | Tests use saved responses, so they run without an API key and without cost.                                                        |
| Keep dispatch and permissions in application code | The recipe only recommends a decision. Your application decides what to do with it.                                                |
| Explain any live calls before running them        | Live calls send data to TypeSafe and use your API quota, so you should approve them.                                               |

You can replace the task with another one. For example, use "rank retrieved passages while retaining their source IDs" to select evidence for an answer, or "review proposed tool calls against our application policy" to check an AI agent's actions. The [getting-started examples](../examples/getting-started/README.md) show complete code for these three tasks.

## 3. Review the assistant's work

Before you accept the changes, check that the code:

- handles a `review` result, for example by asking for more detail or passing the case to a person;
- handles errors from invalid input or a failed service call;
- keeps `TYPESAFE_API_KEY` and live calls on the server, never in browser code;
- tests all three outcomes with saved responses rather than live calls.

## Optional: install the jev-recipes skill

Some coding assistants support **skills**: files of instructions that the assistant loads when a task matches. The [jev-recipes skill](../skills/jev-recipes/SKILL.md) teaches an assistant how to find a recipe, handle uncertain results and check a recipe's measured accuracy. With the skill installed, a shorter prompt is usually enough.

To install the skill from GitHub with a compatible skill installer, run:

```sh
npx skills add agencyenterprise/jev-recipes --skill jev-recipes
```

If your assistant does not support this installer, point it at `skills/jev-recipes/SKILL.md` in a copy of this repository. The skill is not part of the npm package and does not need a server.

TypeSafe publishes its own [skill for the underlying API](https://github.com/typesafe-ai/skills). The jev-recipes skill is a separate community project and is not endorsed by TypeSafe.

## Optional: share the documentation with your assistant

The documentation website publishes plain-text indexes that assistants can read:

- [jev-recipes.com/llms.txt](https://jev-recipes.com/llms.txt) lists the guides and every recipe with a short description.
- [jev-recipes.com/llms-full.txt](https://jev-recipes.com/llms-full.txt) contains every recipe guide in one file.

These files describe the latest documentation, which can be newer than the version you installed. When they disagree, the installed command-line tool is correct for your project.

## Inspect recipes without calling Jev

You and your assistant can run these commands in any project where jev-recipes is installed. None of them calls the model or needs an API key. The `--no-install` option makes `npx` use your installed version rather than downloading another one.

```sh
npx --no-install jev-recipes list "select evidence" --limit 5
npx --no-install jev-recipes describe rerank
npx --no-install jev-recipes example rerank
npx --no-install jev-recipes demo rerank
npx --no-install jev-recipes evidence rerank
```

| Command    | What it shows                                                                                        |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| `list`     | Recipes that match a search, with short descriptions                                                 |
| `describe` | A recipe's input and result schemas, its limitations and related recipes                             |
| `example`  | Example input as JSON, which you can edit and pass to `run`                                          |
| `demo`     | A saved result for the example input                                                                 |
| `evidence` | How the recipe's accuracy was measured: when, on which cases, with which labels and with what limits |

A passing test with saved responses shows that your code handles each outcome. It does not show how accurate the recipe will be on your data. Before you rely on a recipe, read its `evidence` output and measure it on your own examples with the [evaluation guide](evaluation.md).
