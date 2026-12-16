import path from "path";

/**
 * Vercel serverless filesystem is read-only except /tmp.
 * Locally we keep data under ./data for persistence during dev.
 */
export function getDataDir(): string {
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    return path.join("/tmp", "booking-demo-data");
  }
  return path.join(process.cwd(), "data");
}
