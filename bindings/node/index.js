const { readFileSync } = require("fs");
const { join } = require("path");

const root = join(__dirname, "..", "..");

const binding = require("node-gyp-build")(root);

binding.nodeTypeInfo = require("../../src/node-types.json");

for (const name of ["highlights", "injections", "locals", "tags"]) {
  Object.defineProperty(binding, `${name.toUpperCase()}_QUERY`, {
    enumerable: true,
    get: () => readFileSync(join(root, "queries", `${name}.scm`), "utf8"),
  });
}

module.exports = binding;
