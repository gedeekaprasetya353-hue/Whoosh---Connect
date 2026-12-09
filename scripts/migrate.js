"use strict";

const { createPool, initializeDatabase } = require("../server");

async function main() {
  const pool = createPool();
  try {
    await initializeDatabase(pool);
    console.log("Skema PostgreSQL siap.");
  } finally {
    await pool.end();
  }
}

main().catch(error => {
  console.error(`Migrasi database gagal: ${error.message}`);
  process.exitCode = 1;
});
