import { eq } from "drizzle-orm";
import type { FastifyInstance, FastifyRequest } from "fastify";
import type { FastifyReply } from "fastify/types/reply";
import { contactSchema } from "../schema/Contact";
import { db } from "../db";
import { messeges } from "../db/schema";
import { moderateText } from "../utils/moderation";

async function classifyMessage(id: string, message: string) {
  const result = await moderateText(message);
  if (result) {
    await db
      .update(messeges)
      .set({ moderationStatus: result.flagged ? "flagged" : "clear" })
      .where(eq(messeges.id, id));
  }
}

export default async function (fastify: FastifyInstance) {
  fastify.post("/contact", async (req: FastifyRequest, reply: FastifyReply) => {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply
        .code(400)
        .send({ error: parsed.error.issues[0]?.message || "Invalid Input" });
    }

    const { email, message, name, company, requestId } = parsed.data;
    if (company) return reply.send({ success: true }); // bot trap

    const [saved] = await db
      .insert(messeges)
      .values({ name, email, message, requestId })
      .onConflictDoNothing({ target: messeges.requestId })
      .returning({ id: messeges.id });
    if (!saved) {
      if (!requestId) throw new Error("Enquiry insert returned no ID");
      const original = await db.query.messeges.findFirst({
        where: eq(messeges.requestId, requestId),
        columns: { name: true, email: true, message: true },
      });
      if (original?.name === name && original.email === email && original.message === message) {
        return reply.send({ success: true });
      }
      return reply.code(409).send({ error: "Request ID already used for another enquiry." });
    }

    void classifyMessage(saved.id, message).catch(() => {
      req.log.warn({ messageId: saved.id }, "Enquiry remains pending review");
    });
    return reply.send({ success: true });
  });
}
