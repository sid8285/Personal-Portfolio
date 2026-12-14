import { randomBytes } from "node:crypto";
import { defineBackend } from "@aws-amplify/backend";
import { RemovalPolicy } from "aws-cdk-lib";
import { AttributeType, BillingMode, Table } from "aws-cdk-lib/aws-dynamodb";
import { FunctionUrlAuthType, HttpMethod } from "aws-cdk-lib/aws-lambda";
import { guestbook } from "./functions/guestbook/resource";

// The site's only backend: the Dog Park guestbook. One function behind a public URL, one table.
// Amplify deploys this with the site (see amplify.yml) and writes the URL to amplify_outputs.json,
// which the site reads at build time.

const backend = defineBackend({ guestbook });

const stack = backend.createStack("GuestbookStorage");
const table = new Table(stack, "Guestbook", {
  partitionKey: { name: "pk", type: AttributeType.STRING },
  sortKey: { name: "sk", type: AttributeType.STRING },
  billingMode: BillingMode.PAY_PER_REQUEST,
  timeToLiveAttribute: "expiresAt",
  // Keep the visitor list even if the backend is ever torn down and rebuilt.
  removalPolicy: RemovalPolicy.RETAIN,
});

const fn = backend.guestbook.resources.lambda;
table.grantReadWriteData(fn);
backend.guestbook.addEnvironment("GUESTBOOK_TABLE", table.tableName);
// Salts the daily network hashes. A new one each deploy is fine: they only need to agree within a day.
backend.guestbook.addEnvironment("GUESTBOOK_SALT", randomBytes(16).toString("hex"));

// Where the site lives: only pages from these addresses may sign. The site's domain and Amplify's
// own address for the branch are built in; more can be added (comma-separated) in the Amplify
// console under Hosting → Environment variables as GUESTBOOK_ALLOWED_ORIGINS. In a local sandbox
// (no Amplify app) the local dev servers are allowed instead.
const SITE_ORIGINS = ["https://siddhant-srivastava.com", "https://www.siddhant-srivastava.com"];
const amplifyOrigin =
  process.env.AWS_APP_ID && process.env.AWS_BRANCH
    ? `https://${process.env.AWS_BRANCH.replace(/[^a-zA-Z0-9-]/g, "-")}.${process.env.AWS_APP_ID}.amplifyapp.com`
    : null;
const customOrigins = (process.env.GUESTBOOK_ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);
const allowedOrigins = amplifyOrigin
  ? [...SITE_ORIGINS, amplifyOrigin, ...customOrigins]
  : ["http://localhost:8080", "http://localhost:4173", "http://localhost:5173", ...customOrigins];
backend.guestbook.addEnvironment("GUESTBOOK_ALLOWED_ORIGINS", allowedOrigins.join(","));

// Moderation (npm run guestbook:admin) is switched on by setting GUESTBOOK_ADMIN_TOKEN, a long
// random string, in the same place. Without it, /admin answers "not found".
if (process.env.GUESTBOOK_ADMIN_TOKEN) backend.guestbook.addEnvironment("GUESTBOOK_ADMIN_TOKEN", process.env.GUESTBOOK_ADMIN_TOKEN);

const url = fn.addFunctionUrl({
  authType: FunctionUrlAuthType.NONE,
  cors: { allowedOrigins, allowedMethods: [HttpMethod.GET, HttpMethod.POST], allowedHeaders: ["content-type"] },
});

backend.addOutput({ custom: { guestbookUrl: url.url } });
