import { boolean, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const moderationStatus = pgEnum("moderation_status", [
  "pending",
  "clear",
  "flagged",
]);

export const messeges = pgTable("messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  requestId: uuid("request_id").unique(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  message: text("message").notNull(),
  moderationStatus: moderationStatus("moderation_status").notNull().default("pending"),
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const admins = pgTable("admins", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
});
