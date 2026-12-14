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

const url = fn.addFunctionUrl({
  authType: FunctionUrlAuthType.NONE,
  cors: { allowedOrigins: ["*"], allowedMethods: [HttpMethod.GET, HttpMethod.POST], allowedHeaders: ["content-type"], maxAge: undefined },
});

backend.addOutput({ custom: { guestbookUrl: url.url } });
