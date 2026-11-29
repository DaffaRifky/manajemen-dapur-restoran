import { getSupabaseSession } from "../lib/supabaseSession";

// * menu category data
type MenuCategory = {
    id: number;
    name: string;
};

type MenCatRes = {
    menuCategory: MenuCategory[];
};

export async function getMenuCategory(): Promise<MenuCategory[]> {
    const session = await getSupabaseSession();

    if (!session) throw new Error("No active session");

    const response = await fetch("/api/menu/category", {
        headers: {
            Authorization: `Bearer ${session.access_token}`,
        },
    });

    if (!response.ok) {
        throw new Error(`could not load menu category ${response.status}`);
    }

    const body = await response.json() as MenCatRes;
    return body.menuCategory;

    // how to use inside a component
    /*
    const { data: menuCategory = [] } = useQuery({
        queryKey: ["menu-category"],
        queryFn: getMenuCategories,
    });

    return(
        <p>{menuCategory.name}</p>
    )
    */
}

// * menu item data
type MenuItem = {
    id: number,
    name: string,
    description: string,
    price: number,
    imagePath: string,
    categoryId: number,
}

type MenItRes = {
    menuItem: MenuItem[]
}

export async function getMenuItem(): Promise<MenuItem[]> {
    const session = await getSupabaseSession();

    if (!session) throw new Error("No active session");

    const response = await fetch("/api/menu/item", {
        headers: {
            Authorization: `Bearer ${session.access_token}`,
        },
    });

    if (!response.ok) {
        throw new Error(`could not load menu category ${response.status}`);
    }

    const body = await response.json() as MenItRes;
    return body.menuItem;

    // how to use inside a component
    /*
    const { data: menuItem = [] } = useQuery({
        queryKey: ["menu-Item"],
        queryFn: getMenuItem,
    });

    return(
        {menuItem.map((item) => (
            <p>{item.name}</p>
        ))}
    )
    */
}


// * how to display image (example):
/*
*/