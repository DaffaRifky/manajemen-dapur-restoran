import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { prisma, supabaseAdmin, supabaseAnon } from "../lib/client";
import { requireAuth } from "../middleware/auth";

export const menuRouter = Router();

// ==================================================================
//                  menu category CRUD operation
// ==================================================================

// post menu category
const menuCategorySchema = z.object({
    name: z.string().trim().min(1).max(50)
})

menuRouter.post("/category", requireAuth, async (req: Request, res: Response) => {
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
menuRouter.get("/category", requireAuth , async (req: Request, res: Response) => {
    const auth = req.auth;
    if (!auth) return res.status(401).json({ message: "Unauthorized" });

    const menuCategory = await prisma.menuCategory.findMany({
        where: {
            restaurantId: auth.restaurantId
        }
    });
    res.json({ menuCategory });
});

// update menu category
menuRouter.patch("/category/:id", requireAuth, async (req: Request, res: Response) => {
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

// =======================================================================
//                      menu item CRUD operation
// =======================================================================

// post menu item
const menuItemSchema = z.object({
    name: z.string().trim().min(1).max(50),
    description: z.string().trim().min(1).max(500),
    price: z.number().min(1).max(99_999_999),
    category: z.string().trim().min(1).max(50),
    imagePath: z.string().trim().min(1).max(500)
})

menuRouter.post("/item", requireAuth, async (req: Request, res: Response) => {
    const auth = req.auth
    if (!auth) {
        return res.status(401).json({ message: "Unauthorized" });
    }

    const parsed = menuItemSchema.safeParse(req.body)

    if (!parsed.success) return res.status(400).json({message: z.flattenError(parsed.error)})

    const {name, description, price, category, imagePath} = parsed.data

    const normalizedName = name.trim().toLowerCase();

    const existingName = await prisma.menuItem.findFirst({
        where: {
            restaurantId: auth.restaurantId,
            name: {
                equals: name.trim(),
                mode: "insensitive",
            },
        },
    })

    if (existingName) return res.status(409).json({ message: "Menu item name already exist" })

    // const normalizedCategory = category.trim()

    const menuCategory = await prisma.menuCategory.findUnique({
        where: {
            restaurantId_name: {
                restaurantId: auth.restaurantId,
                name: category.trim(),
            },
        }
    })

    if (!menuCategory) {
        return res.status(404).json({ message: "Menu category not found" })
    }

    const newMenuItem = await prisma.menuItem.create({
        data: {
            restaurantId: auth.restaurantId,
            name,
            categoryId: menuCategory.id,
            description,
            price,
            imagePath
        }
    })

    return res.status(201).json({
        id: newMenuItem.id,
        name: newMenuItem.name,
        description: newMenuItem.description,
        price: newMenuItem.price,
        imagePath: newMenuItem.imagePath
    })
})

// get menu item
menuRouter.get("/item", requireAuth , async (req: Request, res: Response) => {
    const auth = req.auth;
    if (!auth) return res.status(401).json({ message: "Unauthorized" });

    const menuItem = await prisma.menuItem.findMany({
        where: {
            restaurantId: auth.restaurantId
        }
    });
    res.json({ menuItem });
});