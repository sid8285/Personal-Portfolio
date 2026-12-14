import type { LambdaFunctionURLEvent, LambdaFunctionURLResult } from "aws-lambda";
import { handle } from "./core";
import { dynamoStore } from "./dynamoStore";

// Entry point for the guestbook's public function URL. CORS is handled by the function URL itself
// (see amplify/backend.ts).

const store = dynamoStore(process.env.GUESTBOOK_TABLE ?? "");
const salt = process.env.GUESTBOOK_SALT ?? "";

export const handler = async (event: LambdaFunctionURLEvent): Promise<LambdaFunctionURLResult> => {
  try {
    const body = event.body && event.isBase64Encoded ? Buffer.from(event.body, "base64").toString("utf8") : (event.body ?? null);
    const response = await handle(
      { method: event.requestContext.http.method, body, sourceIp: event.requestContext.http.sourceIp },
      store,
      salt,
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
