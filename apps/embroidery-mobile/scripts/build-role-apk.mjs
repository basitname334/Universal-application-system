import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROLES = {
  admin: "Embroidery Admin",
  production_manager: "Embroidery Production",
  manager: "Embroidery Manager",
  digitizer: "Embroidery Digitizer",
  machine_operator: "Embroidery Operator",
  qc: "Embroidery QC",
  cashier: "Embroidery Booking",
  accountant: "Embroidery Accounts",
  hr: "Embroidery HR",
};

const role = (process.argv[2] || "").trim();
if (!ROLES[role]) {
  console.error("Usage: node scripts/build-role-apk.mjs <role>");
  process.exit(1);
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const webBase = (process.env.EMBROIDERY_WEB_URL || "https://universal-application-system.vercel.app").replace(/\/$/, "");
const startUrl = `${webBase}/login?role=${encodeURIComponent(role)}&system=embroidery`;
const packageId = `com.platform.embroidery.${role}`;

writeFileSync(
  join(root, "app", "build.gradle"),
  readFileSync(join(root, "app", "build.gradle"), "utf8").replace(
    /applicationId\s+"[^"]+"/,
    `applicationId "${packageId}"`,
  ),
);
writeFileSync(
  join(root, "app", "src", "main", "res", "values", "strings.xml"),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">${ROLES[role]}</string>
    <string name="start_url">${startUrl.replace(/&/g, "&amp;")}</string>
</resources>
`,
);

const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || join(process.env.LOCALAPPDATA || "", "Android", "Sdk");
writeFileSync(join(root, "local.properties"), `sdk.dir=${sdk.replace(/\\/g, "\\\\")}\n`);
const gradleHome =
  process.env.GRADLE_USER_HOME ||
  (existsSync("D:\\pops\\gradle-home") ? "D:\\pops\\gradle-home" : join(root, ".gradle-home"));

const built =
  process.platform === "win32"
    ? spawnSync("cmd.exe", ["/c", "gradlew.bat", "assembleRelease", "--no-daemon"], {
        cwd: root,
        stdio: "inherit",
        env: {
          ...process.env,
          ANDROID_HOME: sdk,
          ANDROID_SDK_ROOT: sdk,
          GRADLE_USER_HOME: gradleHome,
        },
      })
    : spawnSync(join(root, "gradlew"), ["assembleRelease", "--no-daemon"], {
        cwd: root,
        stdio: "inherit",
        env: {
          ...process.env,
          ANDROID_HOME: sdk,
          ANDROID_SDK_ROOT: sdk,
          GRADLE_USER_HOME: gradleHome,
        },
      });
if (built.error) {
  console.error(built.error.message);
  process.exit(1);
}
if (built.status !== 0) process.exit(built.status ?? 1);

const apkSrc = join(root, "app", "build", "outputs", "apk", "release", "app-release.apk");
if (!existsSync(apkSrc)) {
  console.error("APK missing:", apkSrc);
  process.exit(1);
}
const outDir = join(root, "..", "launcher", "public", "embroidery-apks");
mkdirSync(outDir, { recursive: true });
const apkDest = join(outDir, `embroidery-${role}-release.apk`);
copyFileSync(apkSrc, apkDest);
console.log("Wrote", apkDest);
