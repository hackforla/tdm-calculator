// Installs a pinned version of the official Flyway command-line tool into
// server/.flyway (git-ignored), for the launcher in db/flyway.js.
//
// Run it directly (npm run flyway:install) to install ahead of time; the
// flyway:* scripts also call it, and it does nothing once Flyway is installed.
//
// To upgrade Flyway, change FLYWAY_VERSION and replace every checksum in
// ARCHIVES with the one Redgate publishes next to each archive
// (<archive url>.sha1).

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { Readable } = require("stream");
const { pipeline } = require("stream/promises");
const { spawnSync } = require("child_process");

const FLYWAY_VERSION = "13.15.0";

const DOWNLOAD_BASE_URL =
  "https://download.red-gate.com/maven/release/com/redgate/flyway/flyway-commandline";

// Archives that bundle a Java runtime for one platform, by
// `${process.platform}-${process.arch}`. Other platforms (e.g., arm64 Linux)
// use a generic archive without Java, so they need Java 17 or later installed.
const ARCHIVES = {
  "win32-x64": {
    suffix: "-windows-x64.zip",
    sha1: "667dd7496ea23ad5293b0f252fccbc51c12b8702"
  },
  "linux-x64": {
    suffix: "-linux-x64.tar.gz",
    sha1: "104d20c970b7f999b00e11e131f2673703389de3"
  },
  "darwin-x64": {
    suffix: "-macosx-x64.tar.gz",
    sha1: "171cae8779f130b74cc14021dde656276dd08931"
  },
  "darwin-arm64": {
    suffix: "-macosx-arm64.tar.gz",
    sha1: "9c95f0240eddea5f6681ecdd8953e05f7f6d41fd"
  }
};
const GENERIC_ARCHIVES = {
  win32: { suffix: ".zip", sha1: "a0c896c185876641f94114ab8a360db3aa7b52fc" },
  other: {
    suffix: ".tar.gz",
    sha1: "b1f49328c56156ff8fdf4fdfee0e4180436db36b"
  }
};

const getArchive = () => {
  const archive =
    ARCHIVES[`${process.platform}-${process.arch}`] ||
    GENERIC_ARCHIVES[process.platform === "win32" ? "win32" : "other"];
  const fileName = `flyway-commandline-${FLYWAY_VERSION}${archive.suffix}`;
  return {
    ...archive,
    fileName,
    url: `${DOWNLOAD_BASE_URL}/${FLYWAY_VERSION}/${fileName}`
  };
};

const ARCHIVE = getArchive();
const INSTALL_ROOT = path.join(__dirname, "..", ".flyway");
// Named for the archive (e.g., flyway-13.15.0-windows-x64), so a Windows host
// and a Linux container that share this folder keep separate installs.
const INSTALL_DIR = path.join(
  INSTALL_ROOT,
  ARCHIVE.fileName
    .replace(/^flyway-commandline-/, "flyway-")
    .replace(/\.(zip|tar\.gz)$/, "")
);

// A completed install always has the Flyway command-line jar
const isInstalled = () =>
  fs.existsSync(
    path.join(
      INSTALL_DIR,
      "lib",
      "flyway",
      `flyway-commandline-${FLYWAY_VERSION}.jar`
    )
  );

const DOWNLOAD_ATTEMPTS = 3;

// fetch reports network failures as "fetch failed", with the reason in cause
const describe = error =>
  error.cause ? `${error.message} (${error.cause.message})` : error.message;

// Streams the download to a file, hashing it on the way, and reports progress
// every 10%.
const download = async (url, file) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Download failed: ${response.status} ${url}`);
  }
  const total = Number(response.headers.get("content-length")) || 0;
  const hash = crypto.createHash("sha1");
  let received = 0;
  let reported = 0;

  const body = Readable.fromWeb(response.body);
  body.on("data", chunk => {
    hash.update(chunk);
    received += chunk.length;
    const percent = total ? Math.floor((received / total) * 10) * 10 : 0;
    if (percent > reported) {
      reported = percent;
      console.log(`  ${percent}%`);
    }
  });
  await pipeline(body, fs.createWriteStream(file));
  return hash.digest("hex");
};

// The tar that ships with Windows 10 and later (bsdtar) extracts zip files;
// other tars on the PATH, like Git Bash's, do not.
const extract = (archiveFile, destination) => {
  const tar =
    process.platform === "win32"
      ? path.join(
          process.env.SystemRoot || "C:\\Windows",
          "System32",
          "tar.exe"
        )
      : "tar";
  const result = spawnSync(tar, ["-xf", archiveFile, "-C", destination], {
    stdio: "inherit"
  });
  if (result.error || result.status !== 0) {
    throw new Error(
      `Unable to extract ${archiveFile}: ${
        result.error ? result.error.message : `tar exited with ${result.status}`
      }`
    );
  }
};

// Returns the Flyway install directory, downloading and extracting Flyway
// first if needed.
const ensureFlyway = async () => {
  if (isInstalled()) {
    return INSTALL_DIR;
  }

  const archive = ARCHIVE;
  // Extract into a temporary directory, so an interrupted install is never
  // mistaken for a complete one.
  const workDir = path.join(INSTALL_ROOT, `.install-${process.pid}`);
  const archiveFile = path.join(workDir, archive.fileName);
  fs.rmSync(workDir, { recursive: true, force: true });
  fs.mkdirSync(workDir, { recursive: true });

  try {
    console.log(`Downloading Flyway ${FLYWAY_VERSION} from ${archive.url}`);
    // The archive is large, so retry if the connection drops
    let sha1;
    for (let attempt = 1; !sha1; attempt++) {
      try {
        sha1 = await download(archive.url, archiveFile);
      } catch (error) {
        if (attempt === DOWNLOAD_ATTEMPTS) {
          throw error;
        }
        console.log(`Download failed: ${describe(error)}. Retrying...`);
      }
    }
    if (sha1 !== archive.sha1) {
      throw new Error(
        `Checksum mismatch for ${archive.fileName}: expected ${archive.sha1}, got ${sha1}`
      );
    }

    console.log(`Extracting Flyway ${FLYWAY_VERSION}...`);
    extract(archiveFile, workDir);
    fs.rmSync(archiveFile);

    // Each archive holds a single flyway-<version> directory
    fs.rmSync(INSTALL_DIR, { recursive: true, force: true });
    fs.renameSync(path.join(workDir, `flyway-${FLYWAY_VERSION}`), INSTALL_DIR);
    if (!isInstalled()) {
      throw new Error(`${archive.fileName} did not contain a Flyway install`);
    }
    console.log(`Flyway ${FLYWAY_VERSION} installed in ${INSTALL_DIR}`);
    return INSTALL_DIR;
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
};

module.exports = { FLYWAY_VERSION, ensureFlyway, describe };

if (require.main === module) {
  ensureFlyway().catch(error => {
    console.error(`Unable to install Flyway: ${describe(error)}`);
    process.exit(1);
  });
}
