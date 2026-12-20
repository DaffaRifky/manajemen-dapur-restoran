CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'QRIS', 'DEBIT_CARD', 'BANK_TRANSFER');

ALTER TABLE "Order"
ADD COLUMN "paymentMethod" "PaymentMethod",
ADD COLUMN "amountPaid" DECIMAL(12,2),
ADD COLUMN "changeAmount" DECIMAL(12,2);
