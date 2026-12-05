import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { prisma, supabaseAdmin } from "../lib/client";
import { requireAuth } from "../middleware/auth";

export const staffRouter = Router();

// signup staff logic
const staffSchema = z.object({
  username: z.string().trim().min(3).max(30),
  email: z.email(),
  role: z.enum(["Waiter", "Chef", "Cashier"]),
  password: z.string().min(8),
});

staffRouter.post("/staff", requireAuth, async (req: Request, res: Response) => {
  const auth = req.auth;
  if (!auth) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  if (auth.role !== "Owner") {
    return res.status(403).json({ message: "Only restaurant owners can add staff." });
  }

  const parsed = staffSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ fieldErrors: z.flattenError(parsed.error).fieldErrors });
  }

  const { username, email, role, password } = parsed.data;

  const normalizedUsername = username.trim().toLowerCase();
  const normalizedEmail = email.trim().toLowerCase();

  const [existingUser, existingEmail] = await Promise.all([
    prisma.user.findUnique({ where: { username: normalizedUsername } }),
    prisma.user.findUnique({ where: { email: normalizedEmail } }),
  ]);

  const fieldErrors: Record<string, string> = {};

  if (existingUser) fieldErrors.username = "Username is already taken";
  if (existingEmail) fieldErrors.email = "Email is already registered";

  if (Object.keys(fieldErrors).length > 0) {
    return res.status(409).json({ fieldErrors });
  }

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email: normalizedEmail,
    password,
    email_confirm: true,
  });

  if (error) {
    console.error("Supabase signup failed", error);

    const message = error.message?.toLowerCase() ?? "";
    if (error.code === "email_exists" || message.includes("already") || message.includes("registered")) {
      return res.status(409).json({
        fieldErrors: { email: "Email is already registered" },
      });
    }

    return res.status(400).json({ message: "Could not create account." });
  }

  if (!data.user) {
    return res.status(400).json({ message: "Could not create account." });
  }

  // The Auth user and Prisma records use separate systems, so compensate if provisioning fails.
  try {
    const staff = await prisma.user.create({
      data: {
        id: data.user.id,
        restaurantId: auth.restaurantId,
        username: normalizedUsername,
        email: normalizedEmail,
        role
      }
    });

    return res.status(201).json({ userId: staff.id });

  } catch (e) {
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(data.user.id);

    if (deleteError) {
      console.error("Failed to remove Auth user after restaurant provisioning failed", deleteError);
    }

    if (typeof e === "object" && e !== null && "code" in e && e.code === "P2002") {
      const [duplicateUsername, duplicateEmail] = await Promise.all([
        prisma.user.findUnique({ where: { username: normalizedUsername } }),
        prisma.user.findUnique({ where: { email: normalizedEmail } }),
      ]);

      const duplicateFieldErrors: Record<string, string> = {};
      if (duplicateUsername) duplicateFieldErrors.username = "Username is already taken";
      if (duplicateEmail) duplicateFieldErrors.email = "Email is already registered";

      if (Object.keys(duplicateFieldErrors).length > 0) {
        return res.status(409).json({ fieldErrors: duplicateFieldErrors });
      }
    }

    console.error("Failed to provision restaurant signup", e);

    return res.status(500).json({ message: "Signup failed" });
  }
});

// fetching restaurant staff
staffRouter.get("/staff", requireAuth , async (req: Request, res: Response) => {
  const auth = req.auth;
  if (!auth) return res.status(401).json({ message: "Unauthorized" });
  if (auth.role !== "Owner") {
    return res.status(403).json({ message: "Only restaurant owners can view staff." });
  }

  const staff = await prisma.user.findMany({
    where: {
      restaurantId: auth.restaurantId,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  res.json({ staff });
});

// edit restaurant staff
const staffIdSchema = z.uuid();
const updateStaffSchema = z.object({
  username: z.string().trim().min(3).max(30),
  email: z.email(),
  password: z.string().min(8).optional(),
});

staffRouter.patch("/staff/:id", requireAuth, async (req: Request, res: Response) => {
  const auth = req.auth;
  if (!auth) return res.status(401).json({ message: "Unauthorized" });
  if (auth.role !== "Owner") {
    return res.status(403).json({ message: "Only restaurant owners can edit staff." });
  }

  const parsedId = staffIdSchema.safeParse(req.params.id);
  if (!parsedId.success) return res.status(400).json({ message: "Invalid staff ID" });

  const parsedBody = updateStaffSchema.safeParse(req.body);
  if (!parsedBody.success) {
    return res.status(400).json({ fieldErrors: z.flattenError(parsedBody.error).fieldErrors });
  }

  const staffId = parsedId.data;
  const username = parsedBody.data.username.toLowerCase();
  const email = parsedBody.data.email.trim().toLowerCase();
  const staff = await prisma.user.findFirst({
    where: {
      id: staffId,
      restaurantId: auth.restaurantId,
      role: { in: ["Waiter", "Chef", "Cashier"] },
    },
  });
  if (!staff) return res.status(404).json({ message: "Staff member not found" });

  const [duplicateUsername, duplicateEmail] = await Promise.all([
    prisma.user.findFirst({
      where: { username: { equals: username, mode: "insensitive" }, id: { not: staffId } },
    }),
    prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" }, id: { not: staffId } },
    }),
  ]);

  const fieldErrors: Record<string, string> = {};

  if (duplicateUsername) fieldErrors.username = "Username is already taken";
  if (duplicateEmail) fieldErrors.email = "Email is already registered";

  if (Object.keys(fieldErrors).length > 0) {
    return res.status(409).json({ fieldErrors });
  }

  const emailChanged = staff.email.toLowerCase() !== email;
  try {
    await prisma.user.update({
      where: { id: staffId },
      data: { username, email },
    });
  } catch (error) {
    if (emailChanged) {
      const { error: rollbackError } = await supabaseAdmin.auth.admin.updateUserById(staffId, {
        email: staff.email,
        email_confirm: true,
      });
      if (rollbackError) console.error("Failed to restore staff Auth email after update failure", rollbackError);
    }
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return res.status(409).json({ message: "Username or email is already in use." });
    }
    console.error("Failed to update staff record", error);
    return res.status(500).json({ message: "Staff update failed." });
  }

  if (emailChanged || parsedBody.data.password) {
    const { error } = await supabaseAdmin.auth.admin.updateUserById(staffId, {
      ...(emailChanged ? { email, email_confirm: true } : {}),
      ...(parsedBody.data.password ? { password: parsedBody.data.password } : {}),
    });
    if (error) {
      console.error("Failed to update staff Auth credentials", error);
      try {
        await prisma.user.update({
          where: { id: staffId },
          data: { username: staff.username, email: staff.email },
        });
      } catch (rollbackError) {
        console.error("Failed to restore staff record after Auth update failed", rollbackError);
        return res.status(500).json({ message: "Staff account update failed and the staff record could not be restored." });
      }
      return res.status(400).json({ message: "Could not update staff account credentials." });
    }
  }

  return res.json({ id: staffId, username, email, role: staff.role });
});

// delete restaurant staff
staffRouter.delete("/staff/:id", requireAuth, async (req: Request, res: Response) => {
  const auth = req.auth;
  if (!auth) return res.status(401).json({ message: "Unauthorized" });
  if (auth.role !== "Owner") {
    return res.status(403).json({ message: "Only restaurant owners can delete staff." });
  }

  const parsedId = staffIdSchema.safeParse(req.params.id);
  if (!parsedId.success) return res.status(400).json({ message: "Invalid staff ID" });

  const staffId = parsedId.data;
  const staff = await prisma.user.findFirst({
    where: {
      id: staffId,
      restaurantId: auth.restaurantId,
      role: { in: ["Waiter", "Chef", "Cashier"] },
    },
  });
  if (!staff) return res.status(404).json({ message: "Staff member not found" });

  const deleted = await prisma.user.deleteMany({
    where: {
      id: staffId,
      restaurantId: auth.restaurantId,
      role: { in: ["Waiter", "Chef", "Cashier"] },
    },
  });
  if (deleted.count === 0) return res.status(404).json({ message: "Staff member not found" });

  const { error } = await supabaseAdmin.auth.admin.deleteUser(staffId);
  if (error) {
    console.error("Failed to delete staff Auth user", error);
    try {
      await prisma.user.create({ data: staff });
    } catch (restoreError) {
      console.error("Failed to restore staff record after Auth deletion failed", restoreError);
      return res.status(500).json({ message: "Staff deletion failed and the staff record could not be restored." });
    }
    return res.status(502).json({ message: "Could not delete staff account." });
  }

  return res.status(204).send();
});

