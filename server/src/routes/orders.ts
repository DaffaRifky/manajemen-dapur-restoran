import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/client";
import { requireAuth, requireRole } from "../middleware/auth";

export const ordersRouter = Router();

const paymentSchema = z.object({
  paymentMethod: z.enum(["CASH", "QRIS", "DEBIT_CARD", "BANK_TRANSFER"]),
  amountPaid: z.number().int().positive(),
});

const createOrderSchema = z.object({
  tableId: z.number().int().positive(),
  customerName: z.string().trim().max(100).optional().default(""),
  note: z.string().trim().max(1000).optional().default(""),
  items: z.array(z.object({
    menuItemId: z.number().int().positive(),
    quantity: z.number().int().min(1).max(999),
  })).min(1).max(100).refine(
    (items) => new Set(items.map((item) => item.menuItemId)).size === items.length,
    "Each menu item may only appear once",
  ),
});

ordersRouter.get("/", requireAuth, requireRole("Waiter", "Chef", "Cashier"), async (req: Request, res: Response) => {
  const auth = req.auth;
  if (!auth) return res.status(401).json({ message: "Unauthorized" });

  const orders = await prisma.order.findMany({
    where: { restaurantId: auth.restaurantId },
    include: {
      table: { select: { name: true } },
      items: {
        orderBy: { id: "asc" },
        select: {
          id: true,
          menuItemId: true,
          menuItemName: true,
          menuItemCategory: true,
          unitPrice: true,
          quantity: true,
          subtotal: true,
        },
      },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });

  return res.json({ orders });
});

ordersRouter.patch("/:id/pay", requireAuth, requireRole("Cashier"), async (req: Request, res: Response) => {
  const auth = req.auth;
  if (!auth) return res.status(401).json({ message: "Unauthorized" });

  const parsedId = z.coerce.number().int().positive().safeParse(req.params.id);
  if (!parsedId.success) return res.status(400).json({ message: "ID pesanan tidak valid." });

  const parsedBody = paymentSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({ message: "Pilih metode pembayaran dan masukkan jumlah pembayaran yang valid." });
  }

  const { paymentMethod, amountPaid } = parsedBody.data;
  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id: parsedId.data, restaurantId: auth.restaurantId },
      select: { id: true, status: true, total: true },
    });
    if (!order) return { notFound: true as const };
    if (order.status !== "SERVED") return { notServed: true as const };

    const totalCents = Math.round(Number(order.total.toString()) * 100);
    const amountPaidCents = amountPaid * 100;
    if (amountPaidCents < totalCents) return { insufficient: true as const };

    const changeCents = amountPaidCents - totalCents;
    const updated = await tx.order.updateMany({
      where: {
        id: order.id,
        restaurantId: auth.restaurantId,
        status: "SERVED",
      },
      data: {
        status: "PAID",
        paidAt: new Date(),
        paymentMethod,
        amountPaid: (amountPaidCents / 100).toFixed(2),
        changeAmount: (changeCents / 100).toFixed(2),
      },
    });
    if (updated.count === 0) return { changed: true as const };

    return { orderId: order.id, changeAmount: (changeCents / 100).toFixed(2) };
  });

  if ("notFound" in result) return res.status(404).json({ message: "Pesanan tidak ditemukan." });
  if ("notServed" in result) return res.status(409).json({ message: "Hanya pesanan berstatus SERVED yang dapat dibayar." });
  if ("insufficient" in result) return res.status(400).json({ message: "Jumlah pembayaran kurang dari total pesanan." });
  if ("changed" in result) return res.status(409).json({ message: "Status pesanan berubah. Muat ulang lalu coba lagi." });

  return res.json({ id: result.orderId, status: "PAID", changeAmount: result.changeAmount });
});

ordersRouter.patch("/:id/process", requireAuth, requireRole("Chef"), async (req: Request, res: Response) => {
  const auth = req.auth;
  if (!auth) return res.status(401).json({ message: "Unauthorized" });

  const parsedId = z.coerce.number().int().positive().safeParse(req.params.id);
  if (!parsedId.success) return res.status(400).json({ message: "ID pesanan tidak valid." });

  const updated = await prisma.order.updateMany({
    where: {
      id: parsedId.data,
      restaurantId: auth.restaurantId,
      status: "OPEN",
    },
    data: { status: "PROCESSED" },
  });
  if (updated.count === 0) {
    const order = await prisma.order.findFirst({
      where: { id: parsedId.data, restaurantId: auth.restaurantId },
      select: { id: true },
    });
    if (!order) return res.status(404).json({ message: "Pesanan tidak ditemukan." });
    return res.status(409).json({ message: "Pesanan sudah tidak berstatus OPEN. Muat ulang lalu coba lagi." });
  }

  return res.json({ id: parsedId.data, status: "PROCESSED" });
});

ordersRouter.patch("/:id/ready", requireAuth, requireRole("Chef"), async (req: Request, res: Response) => {
  const auth = req.auth;
  if (!auth) return res.status(401).json({ message: "Unauthorized" });

  const parsedId = z.coerce.number().int().positive().safeParse(req.params.id);
  if (!parsedId.success) return res.status(400).json({ message: "ID pesanan tidak valid." });

  const updated = await prisma.order.updateMany({
    where: {
      id: parsedId.data,
      restaurantId: auth.restaurantId,
      status: "PROCESSED",
    },
    data: { status: "READY" },
  });
  if (updated.count === 0) {
    const order = await prisma.order.findFirst({
      where: { id: parsedId.data, restaurantId: auth.restaurantId },
      select: { id: true },
    });
    if (!order) return res.status(404).json({ message: "Pesanan tidak ditemukan." });
    return res.status(409).json({ message: "Pesanan sudah tidak berstatus PROCESSED. Muat ulang lalu coba lagi." });
  }

  return res.json({ id: parsedId.data, status: "READY" });
});

ordersRouter.post("/", requireAuth, requireRole("Waiter"), async (req: Request, res: Response) => {
  const auth = req.auth;
  if (!auth) return res.status(401).json({ message: "Unauthorized" });

  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Pilih meja dan minimal satu menu dengan jumlah yang valid." });
  }

  const { tableId, customerName, note, items } = parsed.data;
  const order = await prisma.$transaction(async (tx) => {
    const table = await tx.table.findFirst({
      where: { id: tableId, restaurantId: auth.restaurantId },
      select: { id: true, name: true },
    });
    if (!table) return { tableMissing: true as const };

    const activeOrder = await tx.order.findFirst({
      where: {
        restaurantId: auth.restaurantId,
        tableId: table.id,
        status: { not: "PAID" },
      },
      select: { id: true },
    });
    if (activeOrder) return { tableOccupied: true as const };

    const menuItems = await tx.menuItem.findMany({
      where: {
        id: { in: items.map((item) => item.menuItemId) },
        restaurantId: auth.restaurantId,
        isActive: true,
        Category: { isActive: true },
      },
      include: { Category: { select: { name: true } } },
    });
    if (menuItems.length !== items.length) return { itemUnavailable: true as const };

    const itemById = new Map(menuItems.map((item) => [item.id, item]));
    let totalCents = 0;
    const orderItems: {
      menuItemId: number;
      menuItemName: string;
      menuItemCategory: string;
      unitPrice: string;
      quantity: number;
      subtotal: string;
    }[] = [];

    for (const { menuItemId, quantity } of items) {
      const menuItem = itemById.get(menuItemId);
      if (!menuItem) return { itemUnavailable: true as const };

      const unitPriceCents = Math.round(Number(menuItem.price.toString()) * 100);
      const subtotalCents = unitPriceCents * quantity;
      totalCents += subtotalCents;
      orderItems.push({
        menuItemId: menuItem.id,
        menuItemName: menuItem.name,
        menuItemCategory: menuItem.Category.name,
        unitPrice: (unitPriceCents / 100).toFixed(2),
        quantity,
        subtotal: (subtotalCents / 100).toFixed(2),
      });
    }

    if (!Number.isSafeInteger(totalCents)) {
      return { itemUnavailable: true as const };
    }

    const total = (totalCents / 100).toFixed(2);
    const createdOrder = await tx.order.create({
      data: {
        restaurantId: auth.restaurantId,
        tableId: table.id,
        tableName: table.name,
        customerName: customerName || null,
        note: note || null,
        subtotal: total,
        total,
        items: { create: orderItems },
      },
      select: { id: true, status: true },
    });

    return { order: createdOrder };
  }, { isolationLevel: "Serializable" });

  if ("tableMissing" in order) {
    return res.status(404).json({ message: "Meja tidak ditemukan." });
  }
  if ("tableOccupied" in order) {
    return res.status(409).json({ message: "Meja ini masih memiliki pesanan yang belum dibayar." });
  }
  if ("itemUnavailable" in order) {
    return res.status(409).json({ message: "Ada menu yang sudah tidak tersedia. Muat ulang menu lalu coba lagi." });
  }

  return res.status(201).json(order.order);
});

ordersRouter.patch("/:id/serve", requireAuth, requireRole("Waiter"), async (req: Request, res: Response) => {
  const auth = req.auth;
  if (!auth) return res.status(401).json({ message: "Unauthorized" });

  const parsedId = z.coerce.number().int().positive().safeParse(req.params.id);
  if (!parsedId.success) return res.status(400).json({ message: "ID pesanan tidak valid." });

  const existingOrder = await prisma.order.findFirst({
    where: { id: parsedId.data, restaurantId: auth.restaurantId },
    select: { id: true, status: true },
  });
  if (!existingOrder) return res.status(404).json({ message: "Pesanan tidak ditemukan." });
  if (existingOrder.status !== "READY") {
    return res.status(409).json({ message: "Hanya pesanan berstatus READY yang dapat ditandai sudah disajikan." });
  }

  const updated = await prisma.order.updateMany({
    where: {
      id: parsedId.data,
      restaurantId: auth.restaurantId,
      status: "READY",
    },
    data: { status: "SERVED" },
  });
  if (updated.count === 0) {
    return res.status(409).json({ message: "Status pesanan berubah. Muat ulang lalu coba lagi." });
  }

  return res.json({ id: parsedId.data, status: "SERVED" });
});
