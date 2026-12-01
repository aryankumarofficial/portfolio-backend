import { z } from "zod";

export const contactSchema = z.object({
  requestId: z.uuid().optional(),
  name: z.string().trim().min(1),
  email: z.string().trim().pipe(z.email()),
  message: z.string().trim().min(1),
  company: z.string().optional(),
});

export type Contact = z.infer<typeof contactSchema>;
