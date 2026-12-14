import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { prisma, supabaseAdmin, supabaseAnon } from "../lib/client";
import { requireAuth, requireRole } from "../middleware/auth";

export const menuRouter = Router();

// ==================================================================
//                  menu category CRUD operation
// ==================================================================

// post menu category
const menuCategorySchema = z.object({
    name: z.string().trim().min(1).max(50)
})

menuRouter.post("/category", requireAuth, requireRole("Owner"), async (req: Request, res: Response) => {
    const auth = req.auth
    if (!auth) {
        return res.status(401).json({ message: "Unauthorized" });
    }

    const parsed = menuCategorySchema.safeParse(req.body)

    if (!parsed.success) return res.status(400).json({message: z.flattenError(parsed.error)})

    const { name } = parsed.data

    const normalizedName = name.trim().toLowerCase();

    const existingCategory = await prisma.menuCategory.findUnique({
        where: {
            restaurantId_name: {
                restaurantId: auth.restaurantId,
                name: normalizedName,
            },
        }
    })

    if (existingCategory) return res.status(409).json({ message: "Menu category name already exist" })

    const newMenuCategory = await prisma.menuCategory.create({
        data: {
            restaurantId: auth.restaurantId,
            name: name,
        }
    })

    return res.status(201).json({
        id: newMenuCategory.id,
        name: newMenuCategory.name,
    })
})

// get menu category
menuRouter.get("/category", requireAuth, requireRole("Owner", "Waiter", "Chef", "Cashier"), async (req: Request, res: Response) => {
    const auth = req.auth;
    if (!auth) return res.status(401).json({ message: "Unauthorized" });

    const menuCategory = await prisma.menuCategory.findMany({
        where: {
            restaurantId: auth.restaurantId,
            isActive: true,
        }
    });
    res.json({ menuCategory });
});

// update menu category
menuRouter.patch("/category/:id", requireAuth, requireRole("Owner"), async (req: Request, res: Response) => {
    const auth = req.auth;
    if (!auth) return res.status(401).json({ message: "Unauthorized" });

    const parsedId = z.coerce.number().int().positive().safeParse(req.params.id);
    if (!parsedId.success) return res.status(400).json({ message: "Invalid menu category ID" });

    const parsedBody = menuCategorySchema.safeParse(req.body);
    if (!parsedBody.success) {
        return res.status(400).json({ message: "Category name must be between 1 and 50 characters" });
    }

    const categoryId = parsedId.data;
    const { name } = parsedBody.data;
    const category = await prisma.menuCategory.findFirst({
        where: {
            id: categoryId,
            restaurantId: auth.restaurantId,
            isActive: true,
        },
    });

    if (!category) return res.status(404).json({ message: "Menu category not found" });

    const duplicateCategory = await prisma.menuCategory.findFirst({
        where: {
            restaurantId: auth.restaurantId,
            id: { not: categoryId },
            name: { equals: name, mode: "insensitive" },
        },
    });

    if (duplicateCategory) {
        return res.status(409).json({ message: "Menu category name already exists" });
    }

    const updatedCategory = await prisma.menuCategory.updateMany({
        where: {
            id: categoryId,
            restaurantId: auth.restaurantId,
        },
        data: { name },
    });

    if (updatedCategory.count === 0) {
        return res.status(404).json({ message: "Menu category not found" });
    }

    return res.json({ id: categoryId, name });
});

// deactivate menu category and its active menu items
menuRouter.delete("/category/:id", requireAuth, requireRole("Owner"), async (req: Request, res: Response) => {
    const auth = req.auth;
    if (!auth) return res.status(401).json({ message: "Unauthorized" });

    const parsedId = z.coerce.number().int().positive().safeParse(req.params.id);
    if (!parsedId.success) return res.status(400).json({ message: "Invalid menu category ID" });

    const parsedBody = z.object({
        expectedItemCount: z.number().int().nonnegative(),
    }).safeParse(req.body);
    if (!parsedBody.success) {
        return res.status(400).json({ message: "Invalid menu item count confirmation" });
    }

    const result = await prisma.$transaction(async (tx) => {
        const category = await tx.menuCategory.findFirst({
            where: {
                id: parsedId.data,
                restaurantId: auth.restaurantId,
                isActive: true,
            },
        });

        if (!category) return null;

        const activeItemCount = await tx.menuItem.count({
            where: {
                categoryId: category.id,
                restaurantId: auth.restaurantId,
                isActive: true,
            },
        });
        if (activeItemCount !== parsedBody.data.expectedItemCount) {
            return { changedItemCount: activeItemCount };
        }

        const archivedItems = await tx.menuItem.updateMany({
            where: {
                categoryId: category.id,
                restaurantId: auth.restaurantId,
                isActive: true,
            },
            data: { isActive: false },
        });

        await tx.menuCategory.updateMany({
            where: {
                id: category.id,
                restaurantId: auth.restaurantId,
                isActive: true,
            },
            data: { isActive: false },
        });

        return { archivedItemCount: archivedItems.count, changedItemCount: null };
    }, { isolationLevel: "Serializable" });

    if (!result) return res.status(404).json({ message: "Menu category not found" });
    if (result.changedItemCount !== null) {
        return res.status(409).json({
            message: "Menu items changed since confirmation. Please review the category again.",
            activeItemCount: result.changedItemCount,
        });
    }

    return res.json({ id: parsedId.data, archivedItemCount: result.archivedItemCount });
});

// =======================================================================
//                      menu item CRUD operation
// =======================================================================

// post menu item
const menuItemSchema = z.object({
    name: z.string().trim().min(1).max(50),
    description: z.string().trim().min(1).max(500),
    price: z.number().min(1).max(99_999_999),
    categoryId: z.number().int().positive(),
    imagePath: z.string().trim().min(1).max(500)
})

menuRouter.post("/item", requireAuth, requireRole("Owner"), async (req: Request, res: Response) => {
    const auth = req.auth
    if (!auth) {
        return res.status(401).json({ message: "Unauthorized" });
    }

    const parsed = menuItemSchema.safeParse(req.body)

    if (!parsed.success) return res.status(400).json({message: z.flattenError(parsed.error)})

    const {name, description, price, categoryId, imagePath} = parsed.data

    const newMenuItem = await prisma.$transaction(async (tx) => {
        const existingName = await tx.menuItem.findFirst({
            where: {
                restaurantId: auth.restaurantId,
                name: { equals: name, mode: "insensitive" },
            },
        });
        if (existingName) return { conflict: true as const };

        const menuCategory = await tx.menuCategory.findFirst({
            where: {
                id: categoryId,
                restaurantId: auth.restaurantId,
                isActive: true,
            },
        });
        if (!menuCategory) return { categoryMissing: true as const };

        const item = await tx.menuItem.create({
            data: {
                restaurantId: auth.restaurantId,
                name,
                categoryId: menuCategory.id,
                description,
                price,
                imagePath
            }
        });
        return { item };
    }, { isolationLevel: "Serializable" });

    if ("conflict" in newMenuItem) {
        return res.status(409).json({ message: "Menu item name already exists" });
    }
    if ("categoryMissing" in newMenuItem) {
        return res.status(404).json({ message: "Menu category not found" });
    }

    return res.status(201).json({
        id: newMenuItem.item.id,
        name: newMenuItem.item.name,
        description: newMenuItem.item.description,
        price: newMenuItem.item.price,
        imagePath: newMenuItem.item.imagePath
    })
})

// get menu item
menuRouter.get("/item", requireAuth, requireRole("Owner", "Waiter", "Chef", "Cashier"), async (req: Request, res: Response) => {
    const auth = req.auth;
    if (!auth) return res.status(401).json({ message: "Unauthorized" });

    const menuItem = await prisma.menuItem.findMany({
        where: {
            restaurantId: auth.restaurantId,
            isActive: true,
        }
    });
    res.json({ menuItem });
});

const editMenuItemSchema = z.object({
    name: z.string().trim().min(1).max(50),
    description: z.string().trim().max(500).nullable(),
    price: z.number().min(1).max(99_999_999),
    categoryId: z.number().int().positive(),
    imagePath: z.string().trim().min(1).max(500).nullable(),
});

// update menu item
menuRouter.patch("/item/:id", requireAuth, requireRole("Owner"), async (req: Request, res: Response) => {
    const auth = req.auth;
    if (!auth) return res.status(401).json({ message: "Unauthorized" });

    const parsedId = z.coerce.number().int().positive().safeParse(req.params.id);
    if (!parsedId.success) return res.status(400).json({ message: "Invalid menu item ID" });

    const parsedBody = editMenuItemSchema.safeParse(req.body);
    if (!parsedBody.success) {
        return res.status(400).json({ message: "Invalid menu item details" });
    }

    const { name, description, price, categoryId, imagePath } = parsedBody.data;
    const result = await prisma.$transaction(async (tx) => {
        const item = await tx.menuItem.findFirst({
            where: {
                id: parsedId.data,
                restaurantId: auth.restaurantId,
                isActive: true,
            },
        });
        if (!item) return { notFound: true as const };

        const category = await tx.menuCategory.findFirst({
            where: {
                id: categoryId,
                restaurantId: auth.restaurantId,
                isActive: true,
            },
        });
        if (!category) return { categoryMissing: true as const };

        const duplicateName = await tx.menuItem.findFirst({
            where: {
                restaurantId: auth.restaurantId,
                id: { not: item.id },
                name: { equals: name, mode: "insensitive" },
            },
        });
        if (duplicateName) return { conflict: true as const };

        const updatedItem = await tx.menuItem.update({
            where: { id: item.id },
            data: { name, description, price, categoryId: category.id, imagePath },
        });
        return { item: updatedItem };
    }, { isolationLevel: "Serializable" });

    if ("notFound" in result) return res.status(404).json({ message: "Menu item not found" });
    if ("categoryMissing" in result) return res.status(404).json({ message: "Menu category not found" });
    if ("conflict" in result) return res.status(409).json({ message: "Menu item name already exists" });

    return res.json(result.item);
});

// deactivate menu item
menuRouter.delete("/item/:id", requireAuth, requireRole("Owner"), async (req: Request, res: Response) => {
    const auth = req.auth;
    if (!auth) return res.status(401).json({ message: "Unauthorized" });

    const parsedId = z.coerce.number().int().positive().safeParse(req.params.id);
    if (!parsedId.success) return res.status(400).json({ message: "Invalid menu item ID" });

    const result = await prisma.menuItem.updateMany({
        where: {
            id: parsedId.data,
            restaurantId: auth.restaurantId,
            isActive: true,
        },
        data: { isActive: false },
    });

    if (result.count === 0) return res.status(404).json({ message: "Menu item not found" });
    return res.json({ id: parsedId.data });
});