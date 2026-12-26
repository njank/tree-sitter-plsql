# Contributing

## Report a problem

[Open an issue](https://github.com/njank/tree-sitter-plsql/issues) with a short snippet that is valid in Oracle but gives an `ERROR` or a wrong tree. Please replace the names of real tables and packages.

## Change the grammar

You need Node.js, a C compiler and a clone of this repository.

```sh
npm install
npx tree-sitter generate    # after every change of grammar.js, commit src/ as well
npx tree-sitter test        # test/corpus and test/highlight, --update rewrites the expected trees
```

Every new construct needs a test in `test/corpus`. Read the trees that `--update` writes before you commit them.

`scripts/sweep.py` parses a folder with real code. It ranks what fails and shows what a change broke or fixed:

```sh
python scripts/sweep.py C:/git --report before.txt
python scripts/sweep.py C:/git --baseline before.txt
```

## Keep the parser small

`npx tree-sitter generate --report-states-for-rule -` shows where the parse states go.

- Keywords are plain patterns in front of `identifier`, so that Tree-sitter extracts them: it reads each word as an identifier first and turns it into a keyword where one fits. A token from the scanner is never extracted, and two states that differ in one do not merge. With the 57 scanner keywords of version 0.1.0 this grammar would have more than three times as many states.
- Two contexts share their states unless a keyword of one starts like a keyword of the other (`WITH` and `WITHOUT`, `AS` and `ASC`). Every context that cannot be shared costs about 300 states for the expressions in it. That is why `IN`, `OR`, `MOD`, `WITHIN` and the division sign, which can follow any operand, come from the scanner.
- A state at the end of an expression exists once per context, about 50 times. A few single words in `repeat(choice(...))` are nearly free there, a sequence of three words costs 150 states.
- `optional(...)` in front of common rules multiplies states. Shared parts belong into hidden rules, lists of clauses into `repeat(choice(...))`.
- Words in `reserved` never pass as names. This improves the error recovery, but only words that nobody uses as a name belong there.

## Build the Python wheel

`pip wheel .` builds it for your platform.

A GitHub release starts `.github/workflows/publish.yml`, which builds the wheels for all platforms and uploads them to PyPI. The version is in `package.json`, `pyproject.toml`, `Cargo.toml` and `tree-sitter.json`.
