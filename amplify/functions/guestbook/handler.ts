import type { LambdaFunctionURLEvent, LambdaFunctionURLResult } from "aws-lambda";
import { handle, withListCache } from "./core";
import { dynamoStore } from "./dynamoStore";

// Entry point for the guestbook's public function URL. CORS preflight is answered by the function
// URL itself (see amplify/backend.ts); the origin check that actually counts is in core.ts.

const store = withListCache(dynamoStore(process.env.GUESTBOOK_TABLE ?? ""));
const config = {
  salt: process.env.GUESTBOOK_SALT ?? "",
  allowedOrigins: (process.env.GUESTBOOK_ALLOWED_ORIGINS ?? "").split(",").map((o) => o.trim()).filter(Boolean),
  adminToken: process.env.GUESTBOOK_ADMIN_TOKEN,
};

export const handler = async (event: LambdaFunctionURLEvent): Promise<LambdaFunctionURLResult> => {
  try {
    const body = event.body && event.isBase64Encoded ? Buffer.from(event.body, "base64").toString("utf8") : (event.body ?? null);
    const headers = Object.fromEntries(Object.entries(event.headers ?? {}).map(([key, value]) => [key.toLowerCase(), value]));
    const response = await handle(
      { method: event.requestContext.http.method, path: event.rawPath ?? "/", headers, body, sourceIp: event.requestContext.http.sourceIp },
      store,
      config,
    );
    return {
      statusCode: response.status,
      headers: { "content-type": "application/json", ...response.headers },
      body: JSON.stringify(response.body),
    };
  } catch (error) {
    console.error("guestbook error", error);
    return { statusCode: 500, headers: { "content-type": "application/json" }, body: JSON.stringify({ message: "Something went wrong. Try again in a bit." }) };
  }
};
