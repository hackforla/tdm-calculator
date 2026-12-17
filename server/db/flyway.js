// Cross-platform launcher for Flyway, used by the flyway:* npm scripts.
//
// node-flywaydb always downloads the x64 build of Flyway, whose launcher script
// insists on its bundled x64 Java, so it fails on systems that cannot run x64
// binaries (e.g., arm64 Linux containers). Flyway itself is pure Java, so we let
// node-flywaydb download it, then run it with the first Java that works here.

const path = require("path");
const { spawn, spawnSync } = require("child_process");
const { ensureArtifacts } = require("node-flywaydb/lib/download");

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

// Same classpath and JVM options as Flyway's own launcher scripts
const getJavaArgs = (installDir, env) => {
  const classpath = [
    env.CLASSPATH,
    ...[
      ["lib"],
      ["lib", "aad"],
      ["lib", "oracle_wallet"],
      ["lib", "community"],
      ["drivers"],
      ["drivers", "gcp"]
    ].map(dir => path.join(installDir, ...dir, "*"))
  ]
    .filter(Boolean)
    .join(path.delimiter);

  return [
    ...(env.JAVA_ARGS || "").split(/\s+/).filter(Boolean),
    process.platform === "linux"
      ? "-Djava.security.egd=file:/dev/../dev/urandom"
      : `-Djava.library.path=${path.join(installDir, "native")}`,
    "-cp",
    classpath,
    "org.flywaydb.commandline.Main"
  ];
};

const run = command => {
  const config = require("./flyway-config.js")();

  if (command === "clean" && !config.cleanAllowed) {
    return fail(
      "WARNING: flyway:clean is disabled. It drops every object in the database."
    );
  }

  ensureArtifacts(config, (err, flywayBin) => {
    if (err) {
      return fail(`Unable to download Flyway: ${err.message || err}`);
    }

    const installDir = path.dirname(flywayBin);
    const env = { ...process.env, ...config.env };
    const java = findJava(installDir, env);
    if (!java) {
      return fail(
        "The Java bundled with Flyway does not run on this system, and no other " +
          "Java was found. Install Java 17 or later and set JAVA_HOME."
      );
    }

    const flywayArgs = Object.entries(config.flywayArgs).map(
      ([key, value]) => `-${key}=${value}`
    );

    // Run Java without a shell, so special characters in the database url or
    // password need no escaping.
    spawn(java, [...getJavaArgs(installDir, env), ...flywayArgs, command], {
      env,
      stdio: "inherit"
    })
      .on("error", error => fail(`Unable to start Flyway: ${error.code}`))
      .on("close", code => process.exit(code === null ? 1 : code));
  });
};

const command = process.argv[2];
if (process.argv.length !== 3 || !COMMANDS.includes(command)) {
  fail(`Usage: node db/flyway.js <${COMMANDS.join("|")}>`);
}
run(command);
