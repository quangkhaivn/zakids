/**
 * Quản lý PostgreSQL cho môi trường phát triển.
 *
 * Dùng bản PostgreSQL thật đi kèm gói embedded-postgres nên không cần cài đặt
 * PostgreSQL vào máy hay cần quyền admin.
 *
 * Máy chủ được bật/tắt bằng pg_ctl — công cụ chuẩn của PostgreSQL — để tiến
 * trình chạy độc lập, không tắt theo cửa sổ terminal đã gọi lệnh.
 *
 * Dữ liệu đặt ngoài thư mục dự án vì đường dẫn dự án có khoảng trắng, mà initdb
 * trên Windows không xử lý được đường dẫn dạng đó.
 *
 * Cách dùng: npm run db:start | npm run db:stop
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import os from "node:os";
import { Client } from "pg";

const DATA_DIR =
  process.env.PGDATA_DIR ??
  (process.platform === "win32"
    ? path.join(os.homedir(), "AppData", "Local", "zakids-shop", "pgdata")
    : path.join(os.homedir(), ".zakids-shop", "pgdata"));

// Cổng 5434 để chạy song song được với website gốc (cổng 5433)
const PORT = Number(process.env.PGPORT ?? 5434);
const USER = process.env.PGUSER ?? "postgres";
const PASSWORD = process.env.PGPASSWORD ?? "postgres";
const DATABASE = process.env.PGDATABASE ?? "zakids";
const SHADOW_DATABASE = `${DATABASE}_shadow`;

// Tính theo vị trí của chính file script, không theo thư mục đang đứng — chạy
// lệnh từ thư mục nào cũng tìm đúng bộ công cụ PostgreSQL.
const PROJECT_ROOT = path.resolve(__dirname, "..");

// Gói embedded-postgres cài sẵn bản PostgreSQL đúng cho từng hệ điều hành:
// windows-x64, linux-x64, darwin-arm64...
const PLATFORM_DIR = `${process.platform === "win32" ? "windows" : process.platform}-${process.arch}`;

const BIN_DIR = path.join(
  PROJECT_ROOT,
  "node_modules",
  "@embedded-postgres",
  PLATFORM_DIR,
  "native",
  "bin",
);

const LOG_FILE = path.join(path.dirname(DATA_DIR), "postgres.log");

function binary(name: string): string {
  return path.join(BIN_DIR, process.platform === "win32" ? `${name}.exe` : name);
}

function run(command: string, args: string[]): { ok: boolean; output: string } {
  const result = spawnSync(command, args, { encoding: "utf8" });
  return {
    ok: result.status === 0,
    output: `${result.stdout ?? ""}${result.stderr ?? ""}`.trim(),
  };
}

/**
 * Dành riêng cho lệnh khởi động: máy chủ postgres chạy nền vẫn giữ ống xuất mà
 * nó thừa hưởng, nên nếu đọc stdout thì lệnh sẽ treo mãi dù máy chủ đã lên.
 * Bỏ qua stdio để lệnh trả về ngay; nhật ký đã được ghi vào file log.
 */
function runDetached(command: string, args: string[]): boolean {
  return spawnSync(command, args, { stdio: "ignore" }).status === 0;
}

function isRunning(): boolean {
  return run(binary("pg_ctl"), ["-D", DATA_DIR, "status"]).ok;
}

function initialise() {
  console.log(`Khởi tạo cụm dữ liệu PostgreSQL tại ${DATA_DIR} ...`);
  mkdirSync(path.dirname(DATA_DIR), { recursive: true });

  // initdb nhận mật khẩu qua file để không lộ trên dòng lệnh
  const passwordFile = path.join(os.tmpdir(), `zakids-pgpass-${Date.now()}`);
  writeFileSync(passwordFile, PASSWORD, "utf8");

  const result = run(binary("initdb"), [
    "-D",
    DATA_DIR,
    "-U",
    USER,
    `--pwfile=${passwordFile}`,
    "--auth=scram-sha-256",
    "-E",
    "UTF8",
  ]);

  if (!result.ok) {
    throw new Error(`initdb thất bại:\n${result.output}`);
  }
}

async function createDatabaseIfMissing() {
  const client = new Client({
    host: "localhost",
    port: PORT,
    user: USER,
    password: PASSWORD,
    database: "postgres",
  });

  await client.connect();

  // Database phụ dùng cho lệnh tạo migration. Prisma vốn tự tạo lấy, nhưng nó
  // tạo theo mã hoá mặc định của cụm (WIN1252 trên Windows) nên migration nào
  // có tiếng Việt có dấu cũng chạy hỏng. Tạo sẵn ở đây bằng UTF8 để tránh.
  for (const name of [DATABASE, SHADOW_DATABASE]) {
    const existing = await client.query(
      "select 1 from pg_database where datname = $1",
      [name],
    );

    if (existing.rowCount === 0) {
      // Ép UTF8 để lưu được tiếng Việt có dấu — mặc định trên Windows là WIN1252
      await client.query(
        `CREATE DATABASE "${name}" WITH ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C' TEMPLATE template0`,
      );
      console.log(`Đã tạo database "${name}" (UTF8)`);
    }
  }

  await client.end();
}

async function start() {
  if (isRunning()) {
    console.log(`PostgreSQL đã chạy sẵn ở cổng ${PORT}`);
  } else {
    if (!existsSync(path.join(DATA_DIR, "PG_VERSION"))) {
      initialise();
    }

    const started = runDetached(binary("pg_ctl"), [
      "-D",
      DATA_DIR,
      "-l",
      LOG_FILE,
      "-o",
      `-p ${PORT}`,
      "-w",
      "start",
    ]);

    if (!started) {
      throw new Error(
        `Không khởi động được PostgreSQL. Xem log tại ${LOG_FILE}`,
      );
    }

    console.log(`PostgreSQL đang chạy ở cổng ${PORT}`);
  }

  await createDatabaseIfMissing();

  console.log(
    `DATABASE_URL="postgresql://${USER}:${PASSWORD}@localhost:${PORT}/${DATABASE}?schema=public"`,
  );
}

function stop() {
  if (!isRunning()) {
    console.log("PostgreSQL vốn đã dừng.");
    return;
  }

  const result = run(binary("pg_ctl"), ["-D", DATA_DIR, "-m", "fast", "stop"]);
  if (!result.ok) {
    throw new Error(`Không dừng được PostgreSQL:\n${result.output}`);
  }

  console.log("Đã dừng PostgreSQL");
}

const command = process.argv[2];

if (command === "start") {
  start().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
} else if (command === "stop") {
  try {
    stop();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
} else {
  console.error("Cách dùng: tsx scripts/db.ts <start|stop>");
  process.exit(1);
}
