import { DynamoDBClient, TransactionCanceledException } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, QueryCommand, TransactWriteCommand } from "@aws-sdk/lib-dynamodb";
import { unmarshall } from "@aws-sdk/util-dynamodb";
import { DAY_SECONDS, STATUSES, type Entry, type Status, type Store } from "./core";

// The guestbook in one DynamoDB table (partition key `pk`, sort key `sk`, TTL on `expiresAt`):
//   ENTRY#public / <entry id>   shown on the site
//   ENTRY#review / <entry id>   waiting for a look
//   ENTRY#hidden / <entry id>   taken down
//   VISITOR#<hash> / -          one per browser, kept for good
//   NETWORK#<hash> / -          entries from one network today (expires)
//   BLOCK#<hash> / -            entries from one provider's block of addresses today (expires)
//   SITE#<day> / -              entries from everyone today (expires)
// An entry id starts with the time it was signed, so each list reads newest first.

const partition = (status: Status) => `ENTRY#${status}`;

export function dynamoStore(tableName: string): Store {
  const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
  const toEntry = (item: Record<string, unknown>, status: Status): Entry => ({
    id: String(item.sk),
    name: String(item.name),
    at: String(item.at),
    status,
  });

  return {
    async list(status, limit) {
      const result = await db.send(
        new QueryCommand({
          TableName: tableName,
          KeyConditionExpression: "pk = :pk",
          ExpressionAttributeValues: { ":pk": partition(status) },
          ScanIndexForward: false,
          Limit: limit,
        }),
      );
      return (result.Items ?? []).map((item) => toEntry(item, status));
    },

    async add({ entry, visitorKey, networkKey, blockKey, siteKey, nowSeconds, networkLimit, blockLimit, siteLimit }) {
      const counter = (pk: string, limit: number) => ({
        Update: {
          TableName: tableName,
          Key: { pk, sk: "-" },
          UpdateExpression: "SET n = if_not_exists(n, :zero) + :one, expiresAt = :expires",
          ConditionExpression: "attribute_not_exists(n) OR n < :limit",
          ExpressionAttributeValues: { ":zero": 0, ":one": 1, ":limit": limit, ":expires": nowSeconds + 2 * DAY_SECONDS },
        },
      });
      try {
        await db.send(
          new TransactWriteCommand({
            TransactItems: [
              {
                Put: {
                  TableName: tableName,
                  Item: { pk: `VISITOR#${visitorKey}`, sk: "-", id: entry.id, name: entry.name, at: entry.at, status: entry.status },
                  ConditionExpression: "attribute_not_exists(pk)",
                  ReturnValuesOnConditionCheckFailure: "ALL_OLD",
                },
              },
              counter(`NETWORK#${networkKey}`, networkLimit),
              counter(`BLOCK#${blockKey}`, blockLimit),
              counter(`SITE#${siteKey}`, siteLimit),
              { Put: { TableName: tableName, Item: { pk: partition(entry.status), sk: entry.id, name: entry.name, at: entry.at } } },
            ],
          }),
        );
        return { ok: true };
      } catch (error) {
        if (!(error instanceof TransactionCanceledException)) throw error;
        const reasons = error.CancellationReasons ?? [];
        const failed = (i: number) => reasons[i]?.Code === "ConditionalCheckFailed";
        if (failed(0)) {
          const old = reasons[0]?.Item ? unmarshall(reasons[0].Item) : {};
          const status = STATUSES.includes(old.status) ? (old.status as Status) : "public";
          return { ok: false, reason: "visitor", existing: { id: String(old.id ?? ""), name: String(old.name ?? ""), at: String(old.at ?? ""), status } };
        }
        if (failed(1)) return { ok: false, reason: "network" };
        if (failed(2)) return { ok: false, reason: "block" };
        if (failed(3)) return { ok: false, reason: "site" };
        throw error;
      }
    },

    async setStatus(id, status) {
      for (const from of STATUSES) {
        const found = await db.send(new GetCommand({ TableName: tableName, Key: { pk: partition(from), sk: id } }));
        if (!found.Item) continue;
        if (from === status) return true;
        await db.send(
          new TransactWriteCommand({
            TransactItems: [
              { Delete: { TableName: tableName, Key: { pk: partition(from), sk: id } } },
              { Put: { TableName: tableName, Item: { ...found.Item, pk: partition(status) } } },
            ],
          }),
        );
        return true;
      }
      return false;
    },
  };
}
