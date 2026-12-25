BEGIN;

-- System channels are distinct from user-created channels.
CREATE TYPE "SystemRoomKind" AS ENUM ('WELCOME');
ALTER TABLE "Room" ADD COLUMN "systemKind" "SystemRoomKind";
CREATE UNIQUE INDEX "Room_workspaceId_systemKind_key" ON "Room"("workspaceId", "systemKind");

-- System messages are not authored by a human workspace member.
ALTER TABLE "Message" ADD COLUMN "isSystem" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Message" ALTER COLUMN "senderId" DROP NOT NULL;
ALTER TABLE "Message" ADD CONSTRAINT "Message_system_sender_check"
  CHECK (("isSystem" AND "senderId" IS NULL) OR (NOT "isSystem" AND "senderId" IS NOT NULL));

-- Create the system channel for existing workspaces. Never convert an ordinary
-- channel named welcome or rewrite its messages.
INSERT INTO "Room" ("id", "workspaceId", "createdByMemberId", "name", "description", "type", "systemKind", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, w."id", m."id", 'Welcome',
       'Automatic announcements when new members join.', 'PUBLIC'::"RoomType",
       'WELCOME'::"SystemRoomKind", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "Workspace" w
JOIN LATERAL (
  SELECT wm."id"
  FROM "WorkspaceMember" wm
  WHERE wm."workspaceId" = w."id"
  ORDER BY (wm."role" = 'OWNER') DESC, wm."joinedAt", wm."id"
  LIMIT 1
) m ON true
ON CONFLICT ("workspaceId", "systemKind") DO NOTHING;

COMMIT;
