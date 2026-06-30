// Standalone compiler: uses the solc npm package directly (no network),
// then writes Hardhat-compatible artifacts so `hardhat test --no-compile` works.
const fs = require("fs");
const path = require("path");
const solc = require("solc");

const ROOT = __dirname;
const CONTRACTS = path.join(ROOT, "contracts");

// Resolve imports from node_modules (OpenZeppelin) and local contracts.
function findImport(importPath) {
  let full;
  if (importPath.startsWith("@")) {
    full = path.join(ROOT, "node_modules", importPath);
  } else {
    full = path.join(CONTRACTS, importPath);
  }
  try {
    return { contents: fs.readFileSync(full, "utf8") };
  } catch (e) {
    return { error: "File not found: " + importPath };
  }
}

const sources = {};
for (const f of fs.readdirSync(CONTRACTS)) {
  if (f.endsWith(".sol")) {
    sources["contracts/" + f] = { content: fs.readFileSync(path.join(CONTRACTS, f), "utf8") };
  }
}

const input = {
  language: "Solidity",
  sources,
  settings: {
    optimizer: { enabled: true, runs: 200 },
    outputSelection: { "*": { "*": ["abi", "evm.bytecode", "evm.deployedBytecode"] } },
  },
};

const out = JSON.parse(solc.compile(JSON.stringify(input), { import: findImport }));

if (out.errors) {
  let fatal = false;
  for (const e of out.errors) {
    console.log(e.formattedMessage);
    if (e.severity === "error") fatal = true;
  }
  if (fatal) { console.error("Compilation failed."); process.exit(1); }
}

// Write Hardhat-style artifacts.
const ARTIFACTS = path.join(ROOT, "artifacts", "contracts");
for (const sourceName of Object.keys(out.contracts)) {
  for (const contractName of Object.keys(out.contracts[sourceName])) {
    const c = out.contracts[sourceName][contractName];
    const dir = path.join(ARTIFACTS, path.basename(sourceName));
    fs.mkdirSync(dir, { recursive: true });
    const artifact = {
      _format: "hh-sol-artifact-1",
      contractName,
      sourceName,
      abi: c.abi,
      bytecode: "0x" + c.evm.bytecode.object,
      deployedBytecode: "0x" + c.evm.deployedBytecode.object,
      linkReferences: c.evm.bytecode.linkReferences || {},
      deployedLinkReferences: c.evm.deployedBytecode.linkReferences || {},
    };
    fs.writeFileSync(path.join(dir, contractName + ".json"), JSON.stringify(artifact, null, 2));
    console.log("wrote artifact:", contractName);
  }
}
console.log("Done.");
