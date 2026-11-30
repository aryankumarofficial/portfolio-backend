import type { FastifyInstance } from "fastify";
import { db } from "../db";
import { messeges } from "../db/schema";
import { desc, eq } from "drizzle-orm";

export default function (fastify: FastifyInstance) {
  fastify.get(
    "/messages",
    { preHandler: fastify.authenticate },
    async (req, reply) =>
      await db.select().from(messeges).orderBy(desc(messeges.createdAt)),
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
