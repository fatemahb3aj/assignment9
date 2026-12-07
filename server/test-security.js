import bcrypt from "bcrypt";
import crypto from "node:crypto";
import { performance } from "node:perf_hooks";
import { writeFileSync } from "node:fs";

const results = [];
const password = "TestPassword123";

function log(message) {
  console.log(message);
  results.push(message);
}

async function run() {
  let start = performance.now();

  crypto.createHash("sha256")
    .update(password)
    .digest("hex");

  log(`SHA-256: ${(performance.now() - start).toFixed(3)} ms`);

  for (const cost of [10, 14]) {
    start = performance.now();

    await bcrypt.hash(password, cost);

    log(`bcrypt cost ${cost}: ${(performance.now() - start).toFixed(3)} ms`);
  }

  for (const email of [
    "user1@example.com",
    "unknown-test@example.com"
  ]) {
    for (let i = 1; i <= 5; i++) {
      start = performance.now();

      const response = await fetch(
        "http://localhost:3000/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            email,
            password: "WrongPassword123"
          })
        }
      );

      await response.json();

      log(`${email}, attempt ${i}: ${response.status}, ${(performance.now() - start).toFixed(2)} ms`);
    }
  }

  writeFileSync(
    "security-test-results.txt",
    results.join("\n")
  );

  console.log("Security experiments completed.");
}

run().catch(console.error);