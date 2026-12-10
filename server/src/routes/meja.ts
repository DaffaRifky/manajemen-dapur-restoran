import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/client";
import { requireAuth } from "../middleware/auth";

export const mejaRouter = Router();

const mejaSchema = z.object({
  name: z.string().trim().min(1).max(50),
  chairs: z.number().int().positive(),
});

function getOwnerAuth(req: Request, res: Response) {
  const auth = req.auth;
  if (!auth) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }
  if (auth.role !== "Owner") {
    res.status(403).json({ message: "Only restaurant owners can manage tables." });
    return;
  }
  return auth;
}

function isUniqueConstraintError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

mejaRouter.get("/meja", requireAuth, async (req: Request, res: Response) => {
  const auth = getOwnerAuth(req, res);
  if (!auth) return;

  const meja = await prisma.table.findMany({
    where: { restaurantId: auth.restaurantId },
    orderBy: { name: "asc" },
  });
  return res.json({ meja });
});

mejaRouter.post("/meja", requireAuth, async (req: Request, res: Response) => {
  const auth = getOwnerAuth(req, res);
  if (!auth) return;

  const parsed = mejaSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ fieldErrors: z.flattenError(parsed.error).fieldErrors });
  }

  const { name, chairs } = parsed.data;
  const existingMeja = await prisma.table.findFirst({
    where: {
      restaurantId: auth.restaurantId,
      name: { equals: name, mode: "insensitive" },
    },
  });
  if (existingMeja) return res.status(409).json({ message: "Nama meja sudah digunakan." });

  try {
    const meja = await prisma.table.create({
      data: { restaurantId: auth.restaurantId, name, chairs },
      select: { id: true, name: true, chairs: true },
    });
    return res.status(201).json(meja);
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return res.status(409).json({ message: "Nama meja sudah digunakan." });
    }
    throw error;
  }
});

mejaRouter.patch("/meja/:id", requireAuth, async (req: Request, res: Response) => {
  const auth = getOwnerAuth(req, res);
  if (!auth) return;

  const parsedId = z.coerce.number().int().positive().safeParse(req.params.id);
  if (!parsedId.success) return res.status(400).json({ message: "ID meja tidak valid." });

  const parsedBody = mejaSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({ fieldErrors: z.flattenError(parsedBody.error).fieldErrors });
  }

  const id = parsedId.data;
  const { name, chairs } = parsedBody.data;
  const existingMeja = await prisma.table.findFirst({
    where: { id, restaurantId: auth.restaurantId },
  });
  if (!existingMeja) return res.status(404).json({ message: "Meja tidak ditemukan." });

  const duplicateMeja = await prisma.table.findFirst({
    where: {
      restaurantId: auth.restaurantId,
      id: { not: id },
      name: { equals: name, mode: "insensitive" },
    },
  });
  if (duplicateMeja) return res.status(409).json({ message: "Nama meja sudah digunakan." });

  try {
    const updatedMeja = await prisma.table.updateMany({
      where: { id, restaurantId: auth.restaurantId },
      data: { name, chairs },
    });
    if (updatedMeja.count === 0) return res.status(404).json({ message: "Meja tidak ditemukan." });
    return res.json({ id, name, chairs });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return res.status(409).json({ message: "Nama meja sudah digunakan." });
    }
    throw error;
  }
});

mejaRouter.delete("/meja/:id", requireAuth, async (req: Request, res: Response) => {
  const auth = getOwnerAuth(req, res);
  if (!auth) return;

  const parsedId = z.coerce.number().int().positive().safeParse(req.params.id);
  if (!parsedId.success) return res.status(400).json({ message: "ID meja tidak valid." });

  const deletedMeja = await prisma.table.deleteMany({
    where: {
      id: parsedId.data,
      restaurantId: auth.restaurantId,
    },
  });
  if (deletedMeja.count === 0) return res.status(404).json({ message: "Meja tidak ditemukan." });
  return res.status(204).send();
});
