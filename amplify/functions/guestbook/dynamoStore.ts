import { DynamoDBClient, TransactionCanceledException } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, QueryCommand, TransactWriteCommand } from "@aws-sdk/lib-dynamodb";
import { unmarshall } from "@aws-sdk/util-dynamodb";
import { DAY_SECONDS, type Entry, type Store } from "./core";

// The guestbook in one DynamoDB table (partition key `pk`, sort key `sk`, TTL on `expiresAt`):
//   ENTRY            / <time>#<id>  the public list, newest last in key order
//   VISITOR#<hash>   / -            one per browser, kept for good
//   NAME#<name>      / -            the same name once a day (expires)
//   NETWORK#<hash>   / -            entries from one network today (expires)

const ENTRY = "ENTRY";

export function dynamoStore(tableName: string): Store {
  const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
  return {
    async list(limit) {
      const result = await db.send(
        new QueryCommand({
          TableName: tableName,
          KeyConditionExpression: "pk = :pk",
          ExpressionAttributeValues: { ":pk": ENTRY },
          ScanIndexForward: false,
          Limit: limit,
        }),
      );
      return (result.Items ?? []).map((item) => ({ name: String(item.name), at: String(item.at) }));
    },

    async add({ entry, id, visitorKey, nameKey, networkKey, nowSeconds, networkLimit }) {
      try {
        await db.send(
          new TransactWriteCommand({
            TransactItems: [
              {
                Put: {
                  TableName: tableName,
                  Item: { pk: `VISITOR#${visitorKey}`, sk: "-", name: entry.name, at: entry.at },
                  ConditionExpression: "attribute_not_exists(pk)",
                  ReturnValuesOnConditionCheckFailure: "ALL_OLD",
                },
              },
              {
                Put: {
                  TableName: tableName,
                  Item: { pk: `NAME#${nameKey}`, sk: "-", expiresAt: nowSeconds + DAY_SECONDS },
                  // Expired items can linger until DynamoDB sweeps them, so check the time too.
                  ConditionExpression: "attribute_not_exists(pk) OR expiresAt < :now",
                  ExpressionAttributeValues: { ":now": nowSeconds },
                },
              },
              {
                Update: {
                  TableName: tableName,
                  Key: { pk: `NETWORK#${networkKey}`, sk: "-" },
                  UpdateExpression: "SET n = if_not_exists(n, :zero) + :one, expiresAt = :expires",
                  ConditionExpression: "attribute_not_exists(n) OR n < :limit",
                  ExpressionAttributeValues: { ":zero": 0, ":one": 1, ":limit": networkLimit, ":expires": nowSeconds + 2 * DAY_SECONDS },
                },
              },
              {
                Put: {
                  TableName: tableName,
                  Item: { pk: ENTRY, sk: `${entry.at}#${id}`, name: entry.name, at: entry.at },
                },
              },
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
          const existing: Entry = { name: String(old.name ?? ""), at: String(old.at ?? "") };
          return { ok: false, reason: "visitor", existing };
        }
        if (failed(1)) return { ok: false, reason: "name" };
        if (failed(2)) return { ok: false, reason: "network" };
        throw error;
      }
    },
  };
}
