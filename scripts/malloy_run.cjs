// Run Malloy against the local config. Usage: node scripts/malloy_run.cjs <model.malloy> "<query>" | -f file.malloy-query
// Uses the Malloy runtime bundled with the global malloyyo install (avoids duplicate copies).
const path = require("path"), fs = require("fs"), cp = require("child_process");
const root = path.join(cp.execSync("npm root -g").toString().trim(), "@malloydata", "malloyyo", "node_modules", "@malloydata");
const { SingleConnectionRuntime } = require(path.join(root, "malloy"));
const { DuckDBConnection } = require(path.join(root, "db-duckdb"));
const repo = path.resolve(__dirname, "..");
const cfgFile = ["malloy-config-local.json", "malloy-config.json"].map(f => path.join(repo, f)).find(fs.existsSync);
const cfg = JSON.parse(fs.readFileSync(cfgFile, "utf8")).connections.duckdb;
async function main() {
  const [model, q] = process.argv.slice(2);
  const query = q.startsWith("@") ? fs.readFileSync(q.slice(1), "utf8") : q;
  const modelUrl = new URL("file:///" + path.resolve(model).replace(/\\/g, "/"));
  const connection = new DuckDBConnection({ name: "duckdb", setupSQL: cfg.setupSQL, workingDirectory: path.dirname(path.resolve(model)) });
  const urlReader = { readURL: async (u) => ({ contents: fs.readFileSync(new URL(u), "utf8") }) };
  const rt = new SingleConnectionRuntime({ connection, urlReader });
  const src = `import "${modelUrl.href}"\n${query}`;
  const res = await rt.loadQuery(src).run({ rowLimit: 100000 });
  console.log(JSON.stringify(res.data.toObject(), (k, v) => typeof v === "bigint" ? Number(v) : v));
  process.exit(0);
}
main().catch(e => { console.error("ERROR:", e.message); process.exit(1); });
