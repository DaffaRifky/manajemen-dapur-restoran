import { useState, useRef, type SubmitEvent, type ChangeEvent, useEffect } from "react";
import { InputField, TextAreaField } from "../components/inputComponents";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getSupabaseSession } from "../lib/supabaseSession";
import { supabase } from "../lib/supabase";
import { X } from "lucide-react";

// * ===========================================================
//                        * menu category
// * ===========================================================

export function AddMenuCategory(){
    const [menuCat, setMenuCat] = useState("")

    const queryClient = useQueryClient()

    const menuCategoryMutation = useMutation({
        mutationFn: async () => {
            const session = await getSupabaseSession()

            if (!session) throw new Error("No active session")

            const response = await fetch("/api/menu/category", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${session.access_token}`
                },
                body: JSON.stringify({ name: menuCat.trim() }),
            })

            const body = await response.json().catch(() => ({}))

            if (!response.ok){
                throw new Error(body.message ?? "failed to create new menu category")
            }

            return body

        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["menu-category"] });
            console.log("new menu category successfully made:", menuCat)
            setMenuCat("")
        },
        onError: (error) => {
            console.error(error)
        }
    })



    function handleCategorySubmit(e: SubmitEvent<HTMLFormElement>){
        e.preventDefault()
        if (!menuCat.trim()) return;
        menuCategoryMutation.mutate()
    }

    return(
        <form onSubmit={handleCategorySubmit}>

            {menuCategoryMutation.error  &&
                <div className="mb-2 p-3 bg-red-200 rounded-xl text-red-700 text-xs">
                    <p role="alert">{menuCategoryMutation.error.message}</p>
                </div>
            }

            <InputField
                label="Nama Kategori"
                placeholder="Masukkan nama kategori"
                value={menuCat}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setMenuCat(e.target.value)}
            />

            <hr className="mt-6 mb-2 "/>

            <button
                className="p-2 rounded-xl mt-4 bg-blue-500 hover:bg-blue-400 cursor-pointer text-center text-white w-full"
                disabled={menuCategoryMutation.isPending}
            >
                {menuCategoryMutation.isPending ? "menyimpan..." : "Simpan" }
            </button>
        </form>
    )
}

export function EditMenuCategory({ category, onClose }: { category: { id: number, name: string }, onClose: () => void }){
    const [newCategoryName, setNewCategoryName] = useState(category.name)
    const queryClient = useQueryClient()

    const editMenuCategoryMutation = useMutation({
        mutationFn: async () => {
            const session = await getSupabaseSession()
            if (!session) throw new Error("No active session")

            const response = await fetch(`/api/menu/category/${category.id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${session.access_token}`
                },
                body: JSON.stringify({ name: newCategoryName.trim() }),
            })

            const body = await response.json().catch(() => ({}))
            if (!response.ok) {
                throw new Error(body.message ?? "Failed to update menu category")
            }

            return body
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["menu-category"] })
            onClose()
        }
    })

    function handleCategorySubmit(e: SubmitEvent<HTMLFormElement>){
        e.preventDefault()
        if (!newCategoryName.trim()) return
        if (newCategoryName.trim() === category.name) {
            onClose()
            return
        }
        editMenuCategoryMutation.mutate()
    }

    return(
        <form onSubmit={handleCategorySubmit}>
            {editMenuCategoryMutation.error &&
                <div className="mb-2 p-3 bg-red-200 rounded-xl text-red-700 text-xs">
                    <p role="alert">{editMenuCategoryMutation.error.message}</p>
                </div>
            }

            <InputField
                label="Nama Kategori"
                placeholder="Masukkan nama kategori"
                value={newCategoryName}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setNewCategoryName(e.target.value)}
            />

            <hr className="mt-6 mb-2 "/>

            <button
                disabled={editMenuCategoryMutation.isPending}
                className="p-2 rounded-xl mt-4 bg-blue-500 hover:bg-blue-400 cursor-pointer text-center text-white w-full disabled:opacity-50"
            >
                {editMenuCategoryMutation.isPending ? "Menyimpan..." : "Simpan"}
            </button>
        </form>
    )
}

export function DeleteMenuCategory({ category, onClose }: { category: string, onClose: () => void }){
    const queryClient = useQueryClient()
}

// * ===========================================================
//                          * menu item
// * ===========================================================

export function AddMenuItem({ category }: { category: string }){
    const [newMenuItemVal, setNewMenuItemVal] = useState({
        name: "",
        description: "",
        price: null as number | null,
        imagePath: ""
    })
    type MenuItemData = typeof newMenuItemVal & { category: string }

    const [imageFile, setImageFile] = useState(null as File | null)

    const queryClient = useQueryClient()

    const menuItemMutation = useMutation({
        mutationFn: async (item: MenuItemData) => {
            if (!imageFile) throw new Error("Please choose an image")
            if (item.price === null) throw new Error("Please enter a price")

            const session = await getSupabaseSession()
            if (!session) throw new Error("No active session")

            const {error: uploadError} = await supabase.storage
            .from("menu item images")
            .upload(item.imagePath, imageFile)

            if (uploadError) throw uploadError

            try {
                const response = await fetch("/api/menu/item", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${session.access_token}`
                    },
                    body: JSON.stringify(item)
                })

                const body = await response.json().catch(() => ({}))
                if (!response.ok) {
                    throw new Error(body.message ?? "failed to create new menu item")
                }

                return body
            } catch (error) {
                const { error: cleanupError } = await supabase.storage
                    .from("menu item images")
                    .remove([item.imagePath])

                if (cleanupError) {
                    const message = error instanceof Error ? error.message : String(error)
                    throw new Error(`${message}. Failed to remove uploaded image: ${cleanupError.message}`)
                }

                throw error
            }
        },

        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["menu-items"] })
            setNewMenuItemVal({
                ...newMenuItemVal,
                name: "",
                description: "",
                price: null as number | null,
                imagePath: "",
            })
            setImageFile(null as File | null)
        }
    })

    function handleItemSubmit(e: SubmitEvent<HTMLFormElement>){
        e.preventDefault()
        menuItemMutation.mutate({ ...newMenuItemVal, category })
    }

    // preview image before upload
    const [previewUrl, setPreviewUrl] = useState<string>("");
    const imageInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!imageFile) {
        return;
        }
        setPreviewUrl(URL.createObjectURL(imageFile));

        return () => {
        URL.revokeObjectURL(previewUrl);
        }
    }, [imageFile]);

    return(
        <form onSubmit={handleItemSubmit}>

            {menuItemMutation.error  &&
                <div className="mb-2 p-3 bg-red-200 rounded-xl text-red-700 text-xs">
                    {menuItemMutation.error.message === "The resource already exists" ?
                        <p role="alert">An image with that name already exist, consider changing the image's name</p> :
                        <p role="alert">{menuItemMutation.error.message}</p>
                    }
                </div>
            }

            <InputField
                label="Nama Menu"
                placeholder="Masukkan nama menu"
                type="text"
                value={newMenuItemVal.name}
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    setNewMenuItemVal({...newMenuItemVal, name: e.target.value})
                }}
            />

            <TextAreaField
                label="Deskripsi Menu"
                placeholder="Masukkan deskripsi menu"
                type="text"
                value={newMenuItemVal.description}
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    setNewMenuItemVal({...newMenuItemVal, description: e.target.value})
                }}
            />

            <InputField
                label="Harga Menu"
                placeholder="Masukkan harga menu"
                type="text"
                value={newMenuItemVal.price ?? ""}
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    setNewMenuItemVal({...newMenuItemVal, price: e.target.value === "" ? null : Number(e.target.value)})
                }}
            />

            <InputField
                label="Gambar Menu"
                placeholder="Pilih gambar menu"
                type="file"
                inputRef={imageInputRef}
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    const file = e.target.files?.[0] ?? null

                    setNewMenuItemVal({...newMenuItemVal, imagePath: file ? `${category}/${crypto.randomUUID()}-${file.name}` : ""})

                    setImageFile(file)
                }}
            />

            {previewUrl &&
                <div>
                    <button
                        type="button"
                        aria-label="Hapus gambar yang dipilih"
                        className="absolute m-2 p-1 bg-white/50 hover:bg-white/75 rounded-lg"
                        onClick={() => {
                            if (imageInputRef.current) imageInputRef.current.value = "";
                            setPreviewUrl("");
                            setImageFile(null);
                            setNewMenuItemVal({...newMenuItemVal, imagePath: ""})
                        }}
                    >
                        <X size={20}/>
                    </button>
                    <img src={previewUrl} alt="Preview" className="border-2 border-black/50 border-dashed rounded-xl -z-10 w-full h-40 object-cover" />
                </div>
            }

            <button
                className="p-2 rounded-xl mt-4 bg-blue-500 hover:bg-blue-400 cursor-pointer text-center text-white w-full"
                disabled={menuItemMutation.isPending}
            >
                {menuItemMutation.isPending ? "menyimpan..." : "Simpan" }
            </button>

        </form>
    )
}

export function EditMenuItem({ item, onClose }: { item: any, onClose: () => void }){
    const [editedMenuItemVal, setEditedMenuItemVal] = useState({
        name: item.name,
        description: item.description,
        price: item.price,
        imagePath: item.imagePath
    })
    type EditedMenuItemData = typeof editedMenuItemVal & { category: string }
}

export function DeleteMenuItem({ item, onClose }: { item: any, onClose: () => void }){
    const queryClient = useQueryClient()
}
