import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { db } from "../db";
import { messeges } from "../db/schema";
import { desc, eq, getTableColumns, sql } from "drizzle-orm";

const cursorTimestamp = z.iso.datetime({ local: true, precision: 6 });

export default function (fastify: FastifyInstance) {
  fastify.get<{ Querystring: { paged?: boolean; cursor?: string } }>(
    "/messages",
    {
      preHandler: fastify.authenticate,
      schema: {
        querystring: {
          type: "object",
          properties: {
            paged: { type: "boolean" },
            cursor: {
              type: "string",
              pattern:
                "^(?:[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\\.[0-9]{6}|-infinity)\\|[a-fA-F0-9]{8}(?:-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12}$",
            },
          },
        },
      },
    },
    async (req, reply) => {
      // Existing consumers expect a bare array. The dashboard opts in to pages.
      if (!req.query.paged) {
        return db
          .select()
          .from(messeges)
          .orderBy(desc(messeges.createdAt), desc(messeges.id));
      }

      const pageSize = 25;
      // Preserve PostgreSQL microseconds. JS Dates truncate them and can skip rows.
      // NULL timestamps sort after dated enquiries.
      const sortTime = sql`coalesce(${messeges.createdAt}, '-infinity'::timestamp)`;
      const cursorTime = sql<string>`coalesce(to_char(${messeges.createdAt}, 'YYYY-MM-DD"T"HH24:MI:SS.US'), '-infinity')`;
      const [time, id] = req.query.cursor?.split("|") ?? [];
      if (
        time &&
        time !== "-infinity" &&
        (time.startsWith("0000") || !cursorTimestamp.safeParse(time).success)
      ) {
        return reply.code(400).send({ error: "Invalid inbox cursor." });
      }
      const rows = await db
        .select({ ...getTableColumns(messeges), cursorTime })
        .from(messeges)
        .where(
          time && id
            ? sql`(${sortTime}, ${messeges.id}) < (${time}::timestamp, ${id}::uuid)`
            : undefined,
        )
        .orderBy(desc(sortTime), desc(messeges.id))
        .limit(pageSize + 1);
      const page = rows.slice(0, pageSize);
      const last = page.at(-1);
      return reply.send({
        messages: page.map(({ cursorTime, ...message }) => message),
        nextCursor:
          rows.length > pageSize && last
            ? `${last.cursorTime}|${last.id}`
            : null,
      });
    },
  );
  fastify.patch<{ Params: { id: string } }>(
    "/messages/:id",
    {
      preHandler: fastify.authenticate,
      schema: {
        params: {
          type: "object",
          properties: { id: { type: "string", format: "uuid" } },
          required: ["id"],
        },
      },
    },
    async (req, reply) => {
      const { id } = req.params;
      const [updated] = await db
        .update(messeges)
        .set({ isRead: true })
        .where(eq(messeges.id, id))
        .returning({ id: messeges.id });
      if (!updated)
        return reply.code(404).send({ error: "Enquiry no longer exists." });
      return reply.send({ success: true });
    },
  );
}
