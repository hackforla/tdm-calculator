// Cross-platform launcher for Flyway, used by the flyway:* npm scripts.
//
// db/flyway-install.js installs a pinned version of the official Flyway
// command-line tool. We run its Java directly, not its flyway/flyway.cmd
// scripts, so that:
// - no shell is involved, and special characters in the database url or
//   password need no escaping;
// - platforms with no Java-bundled Flyway build (e.g., arm64 Linux) can use
//   the first Java that works here.

const path = require("path");
const { spawn, spawnSync } = require("child_process");
const { ensureFlyway, describe } = require("./flyway-install");

const COMMANDS = ["migrate", "info", "validate", "repair", "clean"];
const isWindows = process.platform === "win32";
const javaExe = isWindows ? "java.exe" : "java";

const fail = message => {
  console.error(message);
  process.exit(1);
};

const findJava = (installDir, env) =>
  [
    path.join(installDir, "jre", "bin", javaExe),
    env.JAVA_HOME && path.join(env.JAVA_HOME, "bin", javaExe),
    javaExe // found on the PATH
  ].find(
    java =>
      java &&
      spawnSync(java, ["-version"], { env, timeout: 30000 }).status === 0
  );

// Same classpath and JVM options as the flyway and flyway.cmd scripts that
// come with Flyway. Check them again after changing the Flyway version.
const getJavaArgs = (installDir, env) => {
  const classpath = [
    env.CLASSPATH,
    ...[
      ["lib"],
      ["lib", "aad"],
      ["lib", "mcp"],
      ["lib", "agents"],
      ["lib", "plugins"],
      ["lib", "oracle_wallet"],
      ["lib", "flyway"],
      ["lib", "netty"],
      ["drivers"],
      ["drivers", "aws"],
      ["drivers", "cassandra"],
      ["drivers", "couchbase"],
      ["drivers", "mongo"]
    ].map(dir => path.join(installDir, ...dir, "*"))
  ]
    .filter(Boolean)
    .join(path.delimiter);

  return [
    "--enable-native-access=ALL-UNNAMED",
    "-XX:-UseBASE64Intrinsics",
    ...(process.platform === "linux"
      ? []
      : [`-Djava.library.path=${path.join(installDir, "native")}`]),
    ...(env.JAVA_ARGS || "").split(/\s+/).filter(Boolean),
    "-cp",
    classpath,
    "org.flywaydb.commandline.Main"
  ];
};

const run = async command => {
  const config = require("./flyway-config.js")();

  let installDir;
  try {
    installDir = await ensureFlyway();
  } catch (error) {
    return fail(`Unable to install Flyway: ${describe(error)}`);
  }

  // The credentials go to Flyway as environment variables, not command-line
  // arguments, so they don't show in process listings.
  const { user, password, ...settings } = config.flywayArgs;
  const env = {
    ...process.env,
    // Flyway sends usage data to Redgate unless this is set
    REDGATE_DISABLE_TELEMETRY: "true",
    ...(user !== undefined && { FLYWAY_USER: user }),
    ...(password !== undefined && { FLYWAY_PASSWORD: password })
  };

  const java = findJava(installDir, env);
  if (!java) {
    return fail(
      "No Java was found that runs on this system. Install Java 17 or later " +
        "and set JAVA_HOME."
    );
  }

  const flywayArgs = Object.entries(settings).map(
    ([key, value]) => `-${key}=${value}`
  );

  spawn(java, [...getJavaArgs(installDir, env), ...flywayArgs, command], {
    env,
    stdio: "inherit"
  })
    .on("error", error => fail(`Unable to start Flyway: ${error.code}`))
    .on("close", code => process.exit(code === null ? 1 : code));
};

const command = process.argv[2];
if (process.argv.length !== 3 || !COMMANDS.includes(command)) {
  fail(`Usage: node db/flyway.js <${COMMANDS.join("|")}>`);
}
run(command);
