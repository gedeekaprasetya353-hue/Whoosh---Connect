"use strict";

const http = require("node:http");
const { createApp, createPool } = require("../server");

const HOST = "127.0.0.1";
const PORT = 4173;
const pool = createPool();
const app = createApp({ pool });
const server = http.createServer({
  headersTimeout: 10000,
  requestTimeout: 30000,
  keepAliveTimeout: 5000
}, app);
let shuttingDown = false;

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  server.close(async error => {
    if (error && error.code !== "ERR_SERVER_NOT_RUNNING") {
      console.error(`Server gagal ditutup (${error.code || "error"}).`);
      exitCode = 1;
    }
    try {
      await pool.end();
    } catch (poolError) {
      console.error(`PostgreSQL pool gagal ditutup: ${poolError.message}`);
      exitCode = 1;
    }
    process.exitCode = exitCode;
  });
}

server.once("error", error => {
  console.error(`Server lokal gagal dijalankan (${error.code || "error"}).`);
  shutdown(1);
});

process.once("SIGINT", () => {
  console.log("Menghentikan server lokal...");
  shutdown(0);
});
process.once("SIGTERM", () => shutdown(0));

server.listen(PORT, HOST, () => {
  console.log(`Whoosh Connect tersedia di http://${HOST}:${PORT}`);
  console.log("Inisialisasi skema database tidak dijalankan.");
});
