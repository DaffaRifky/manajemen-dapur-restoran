-- Add nullable fields so existing order rows remain valid.
ALTER TABLE "Order"
ADD COLUMN "tableId" INTEGER,
ADD COLUMN "tableName" TEXT,
ADD COLUMN "customerName" TEXT,
ADD COLUMN "note" TEXT;

ALTER TABLE "OrderItem"
ALTER COLUMN "subtotal" TYPE DECIMAL(12,2)
USING "subtotal"::DECIMAL(12,2);

CREATE INDEX "Order_restaurantId_status_createdAt_idx"
ON "Order"("restaurantId", "status", "createdAt");

ALTER TABLE "Order"
ADD CONSTRAINT "Order_tableId_fkey"
FOREIGN KEY ("tableId") REFERENCES "Table"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
