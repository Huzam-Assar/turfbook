// Member 1: sends activity records to the plain Node.js log server (Lab 1)
export async function logActivity(action: string, user: string, details = "") {
  try {
    await fetch(`${process.env.LOG_SERVER_URL ?? "http://127.0.0.1:4000"}/logs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, user, details }),
      signal: AbortSignal.timeout(800),
    });
  } catch {
    // The app keeps working even if the log server is not running
  }
}
