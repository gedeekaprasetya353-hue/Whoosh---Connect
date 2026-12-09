"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const { createPool, initializeDatabase, isValidEmail, normalizeEmail, normalizeName } = require("../server");

const USAGE_PATH = path.join(__dirname, "..", "usage.json");

function getLegacyTimestamp(session, index) {
  const value = typeof session.loggedAt === "string" && session.loggedAt
    ? session.loggedAt
    : `${session.date}T${session.time}+07:00`;
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) {
    throw new Error(`Catatan penggunaan nomor ${index + 1} memiliki waktu yang tidak valid.`);
  }
  return parsed.toISOString();
}

function makeLegacyKey(session, index, name, email, loggedAt) {
  const stableRecord = JSON.stringify({
    index,
    name,
    email,
    loggedAt,
    day: session.day || ""
  });
  return crypto.createHash("sha256").update(stableRecord).digest("hex");
}

async function importUsageSessions(pool, sessions) {
  if (!Array.isArray(sessions)) throw new Error("usage.json harus memiliki array sessions.");
  const client = await pool.connect();
  let inserted = 0;
  try {
    await client.query("BEGIN");
    for (let index = 0; index < sessions.length; index += 1) {
      const session = sessions[index];
      const name = normalizeName(session?.name);
      const sourceEmail = typeof session?.email === "string" ? session.email.trim() : "";
      const email = normalizeEmail(sourceEmail);
      if (!name || (sourceEmail && !isValidEmail(email))) {
        throw new Error(`Catatan penggunaan nomor ${index + 1} memiliki nama atau email yang tidak valid.`);
      }
      const loggedAt = getLegacyTimestamp(session, index);
      const legacyKey = makeLegacyKey(session, index, name, email, loggedAt);
      const userResult = email
        ? await client.query(
          `INSERT INTO users (name, email, created_at, updated_at)
           VALUES ($1, $2, $3, $3)
           ON CONFLICT (email)
           DO UPDATE SET
             name = CASE WHEN EXCLUDED.updated_at > users.updated_at THEN EXCLUDED.name ELSE users.name END,
             updated_at = GREATEST(users.updated_at, EXCLUDED.updated_at)
           RETURNING id`,
          [name, email, loggedAt]
        )
        : await client.query(
          `INSERT INTO users (name, email, created_at, updated_at, legacy_import_key)
           VALUES ($1, NULL, $2, $2, $3)
           ON CONFLICT (legacy_import_key)
           DO UPDATE SET name = EXCLUDED.name
           RETURNING id`,
          [name, loggedAt, legacyKey]
        );
      const userId = userResult.rows[0]?.id;
      if (userId == null) throw new Error(`Pengguna pada catatan nomor ${index + 1} tidak dapat disimpan.`);
      const eventResult = await client.query(
        `INSERT INTO login_events (user_id, display_name, logged_at, legacy_import_key)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (legacy_import_key) DO NOTHING`,
        [userId, name, loggedAt, legacyKey]
      );
      inserted += eventResult.rowCount;
    }
    await client.query("COMMIT");
    return { processed: sessions.length, inserted };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function main() {
  const content = await fs.readFile(USAGE_PATH, "utf8");
  const data = JSON.parse(content);
  if (!data || !Array.isArray(data.sessions)) {
    throw new Error("usage.json harus memiliki array sessions.");
  }
  const pool = createPool();
  try {
    await initializeDatabase(pool);
    const result = await importUsageSessions(pool, data.sessions);
    console.log(`Import selesai: ${result.inserted} catatan baru dari ${result.processed} catatan.`);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error(`Import usage.json gagal: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { getLegacyTimestamp, importUsageSessions, makeLegacyKey };
