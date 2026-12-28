const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');

const seedPath = path.resolve(__dirname, '..', 'prisma', 'seed.ts');
const source = fs.readFileSync(seedPath, 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  fileName: seedPath,
});
const seedModule = new Module(seedPath, module);
seedModule.filename = seedPath;
seedModule.paths = Module._nodeModulePaths(path.dirname(seedPath));
seedModule._compile(outputText, seedPath);
