import { useState, useRef, type SubmitEvent, type ChangeEvent, useEffect } from "react";
import { InputField, TextAreaField } from "../components/inputComponents";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getSupabaseSession } from "../lib/supabaseSession";
import { supabase } from "../lib/supabase";
import { X } from "lucide-react";
import type { MenuCategory, MenuItem } from "../data/menu";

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

export function EditMenuCategory({ category, onClose }: { category: MenuCategory, onClose: () => void }){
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

export function DeleteMenuCategory({ category, itemCount, onClose }: {
    category: MenuCategory,
    itemCount: number,
    onClose: () => void
}){
    const queryClient = useQueryClient()

    const deleteMenuCategoryMutation = useMutation({
        mutationFn: async () => {
            const session = await getSupabaseSession()
            if (!session) throw new Error("No active session")

            const response = await fetch(`/api/menu/category/${category.id}`, {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({ expectedItemCount: itemCount }),
            })
            const body = await response.json().catch(() => ({}))
            if (!response.ok) {
                throw new Error(body.message ?? "Failed to delete menu category")
            }
            return body
        },
        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["menu-category"] }),
                queryClient.invalidateQueries({ queryKey: ["menu-items"] }),
            ])
            onClose()
        },
        onError: async () => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["menu-category"] }),
                queryClient.invalidateQueries({ queryKey: ["menu-items"] }),
            ])
        },
    })

    return(
        <div>
            <p className="text-sm">
                {itemCount > 0
                    ? `Yakin ingin menghapus kategori "${category.name}"? ${itemCount} menu di dalam kategori ini juga akan dihapus dari menu. Riwayat pesanan tetap tersimpan.`
                    : `Yakin ingin menghapus kategori "${category.name}"?`}
            </p>

            {deleteMenuCategoryMutation.error &&
                <div className="mt-3 p-3 bg-red-200 rounded-xl text-red-700 text-xs">
                    <p role="alert">{deleteMenuCategoryMutation.error.message}</p>
                </div>
            }

            <div className="flex gap-2 mt-6">
                <button
                    type="button"
                    onClick={onClose}
                    className="p-2 rounded-xl border border-gray-300 w-full"
                    disabled={deleteMenuCategoryMutation.isPending}
                >
                    Batal
                </button>
                <button
                    type="button"
                    onClick={() => deleteMenuCategoryMutation.mutate()}
                    className="p-2 rounded-xl bg-red-500 hover:bg-red-400 text-white w-full disabled:opacity-50"
                    disabled={deleteMenuCategoryMutation.isPending}
                >
                    {deleteMenuCategoryMutation.isPending ? "Menghapus..." : "Ya, Hapus"}
                </button>
            </div>
        </div>
    )
}

// * ===========================================================
//                          * menu item
// * ===========================================================

export function AddMenuItem({ categoryId, categoryName }: { categoryId: number, categoryName: string }){
    const [newMenuItemVal, setNewMenuItemVal] = useState({
        name: "",
        description: "",
        price: null as number | null,
        imagePath: ""
    })
    type MenuItemData = typeof newMenuItemVal & { categoryId: number }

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
        menuItemMutation.mutate({ ...newMenuItemVal, categoryId })
    }

    // preview image before upload
    const [previewUrl, setPreviewUrl] = useState<string>("");
    const imageInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!imageFile) {
        setPreviewUrl("");
        return;
        }
        const objectUrl = URL.createObjectURL(imageFile);
        setPreviewUrl(objectUrl);

        return () => {
        URL.revokeObjectURL(objectUrl);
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

                    setNewMenuItemVal({...newMenuItemVal, imagePath: file ? `${categoryName}/${crypto.randomUUID()}-${file.name}` : ""})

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

export function EditMenuItem({ item, categories, deleteModalId, onClose }: {
    item: MenuItem,
    categories: MenuCategory[],
    deleteModalId: string,
    onClose: () => void
}){
    const [editedMenuItemVal, setEditedMenuItemVal] = useState({
        name: item.name,
        description: item.description ?? "",
        price: String(item.price),
        categoryId: item.categoryId,
        imagePath: item.imagePath ?? "",
    })
    const [imageFile, setImageFile] = useState<File | null>(null)
    const [previewUrl, setPreviewUrl] = useState("")
    const imageInputRef = useRef<HTMLInputElement>(null)
    const queryClient = useQueryClient()
    const selectedCategory = categories.find((category) => category.id === editedMenuItemVal.categoryId)

    useEffect(() => {
        if (!imageFile) {
            setPreviewUrl("")
            return
        }
        const objectUrl = URL.createObjectURL(imageFile)
        setPreviewUrl(objectUrl)
        return () => URL.revokeObjectURL(objectUrl)
    }, [imageFile])

    const editMenuItemMutation = useMutation({
        mutationFn: async () => {
            if (!editedMenuItemVal.name.trim()) throw new Error("Please enter a menu name")
            const price = Number(editedMenuItemVal.price)
            if (!Number.isFinite(price) || price < 1) throw new Error("Please enter a valid price")
            if (!selectedCategory) throw new Error("Please select a category")

            const session = await getSupabaseSession()
            if (!session) throw new Error("No active session")

            const uploadedImagePath = imageFile
                ? `${selectedCategory.name}/${crypto.randomUUID()}-${imageFile.name}`
                : null
            const imagePath = uploadedImagePath ?? (editedMenuItemVal.imagePath || null)

            if (imageFile && uploadedImagePath) {
                const { error } = await supabase.storage
                    .from("menu item images")
                    .upload(uploadedImagePath, imageFile)
                if (error) throw error
            }

            try {
                const response = await fetch(`/api/menu/item/${item.id}`, {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${session.access_token}`,
                    },
                    body: JSON.stringify({
                        name: editedMenuItemVal.name.trim(),
                        description: editedMenuItemVal.description.trim() || null,
                        price,
                        categoryId: editedMenuItemVal.categoryId,
                        imagePath,
                    }),
                })
                const body = await response.json().catch(() => ({}))
                if (!response.ok) {
                    throw new Error(body.message ?? "Failed to update menu item")
                }
            } catch (error) {
                if (uploadedImagePath) {
                    const { error: cleanupError } = await supabase.storage
                        .from("menu item images")
                        .remove([uploadedImagePath])
                    if (cleanupError) {
                        const message = error instanceof Error ? error.message : String(error)
                        throw new Error(`${message}. Failed to remove uploaded image: ${cleanupError.message}`)
                    }
                }
                throw error
            }

            let warning: string | null = null
            if (imageFile && item.imagePath) {
                const { error } = await supabase.storage
                    .from("menu item images")
                    .remove([item.imagePath])
                if (error) warning = `Menu item updated, but the previous image could not be removed: ${error.message}`
            }
            return { warning }
        },
        onSuccess: async ({ warning }) => {
            await queryClient.invalidateQueries({ queryKey: ["menu-items"] })
            if (!warning) onClose()
        },
    })

    function handleItemSubmit(e: SubmitEvent<HTMLFormElement>){
        e.preventDefault()
        editMenuItemMutation.mutate()
    }

    return(
        <form onSubmit={handleItemSubmit}>
            {editMenuItemMutation.error &&
                <div className="mb-2 p-3 bg-red-200 rounded-xl text-red-700 text-xs">
                    <p role="alert">{editMenuItemMutation.error.message}</p>
                </div>
            }
            {editMenuItemMutation.data?.warning &&
                <div className="mb-2 p-3 bg-yellow-100 rounded-xl text-yellow-800 text-xs">
                    <p role="status">{editMenuItemMutation.data.warning}</p>
                    <button type="button" className="underline mt-2" onClick={onClose}>Tutup</button>
                </div>
            }

            <InputField
                label="Nama Menu"
                placeholder="Masukkan nama menu"
                type="text"
                value={editedMenuItemVal.name}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setEditedMenuItemVal({
                    ...editedMenuItemVal,
                    name: e.target.value,
                })}
            />

            <TextAreaField
                label="Deskripsi Menu"
                placeholder="Masukkan deskripsi menu"
                required={false}
                value={editedMenuItemVal.description}
                onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setEditedMenuItemVal({
                    ...editedMenuItemVal,
                    description: e.target.value,
                })}
            />

            <InputField
                label="Harga Menu"
                placeholder="Masukkan harga menu"
                type="number"
                value={editedMenuItemVal.price}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setEditedMenuItemVal({
                    ...editedMenuItemVal,
                    price: e.target.value,
                })}
            />

            <label htmlFor={`category-${item.id}`} className="text-sm">Kategori</label>
            <select
                id={`category-${item.id}`}
                value={editedMenuItemVal.categoryId}
                onChange={(e: ChangeEvent<HTMLSelectElement>) => setEditedMenuItemVal({
                    ...editedMenuItemVal,
                    categoryId: Number(e.target.value),
                })}
                className="border border-black/50 rounded-lg px-4 py-2 w-full bg-white mt-1 text-sm"
            >
                {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                ))}
            </select>

            <InputField
                label="Gambar Menu (opsional)"
                placeholder="Pilih gambar menu baru"
                type="file"
                inputRef={imageInputRef}
                required={false}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setImageFile(e.target.files?.[0] ?? null)}
            />
            {(previewUrl || (!imageFile && item.imagePath)) &&
                <div className="relative mt-2">
                    {previewUrl && (
                        <button
                            type="button"
                            aria-label="Hapus gambar baru yang dipilih"
                            className="absolute m-2 p-1 bg-white/75 hover:bg-white rounded-lg"
                            onClick={() => {
                                if (imageInputRef.current) imageInputRef.current.value = ""
                                setImageFile(null)
                            }}
                        >
                            <X size={20}/>
                        </button>
                    )}
                    <img
                        src={previewUrl || supabase.storage.from("menu item images").getPublicUrl(item.imagePath ?? "").data.publicUrl}
                        alt="Pratinjau gambar menu"
                        className="border-2 border-black/50 border-dashed rounded-xl w-full h-40 object-cover"
                    />
                </div>
            }

            <div className="flex gap-2 mt-4">
                <button
                    type="submit"
                    className="p-2 rounded-xl bg-blue-500 hover:bg-blue-400 text-center text-white w-full disabled:opacity-50"
                    disabled={editMenuItemMutation.isPending}
                >
                    {editMenuItemMutation.isPending ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
                <button
                    type="button"
                    onClick={() => {
                        const dialog = document.getElementById(deleteModalId)
                        if (dialog instanceof HTMLDialogElement) dialog.showModal()
                    }}
                    className="p-2 rounded-xl bg-red-500 hover:bg-red-400 text-white w-full disabled:opacity-50"
                    disabled={editMenuItemMutation.isPending}
                >
                    Hapus Menu
                </button>
            </div>
        </form>
    )
}

export function DeleteMenuItem({ item, onClose }: { item: MenuItem, onClose: () => void }){
    const queryClient = useQueryClient()

    const deleteMenuItemMutation = useMutation({
        mutationFn: async () => {
            const session = await getSupabaseSession()
            if (!session) throw new Error("No active session")

            const response = await fetch(`/api/menu/item/${item.id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${session.access_token}` },
            })
            const body = await response.json().catch(() => ({}))
            if (!response.ok) throw new Error(body.message ?? "Failed to delete menu item")
            return body
        },
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ["menu-items"] })
            onClose()
        },
    })

    return(
        <div>
            <p className="text-sm">
                Yakin ingin menghapus menu "{item.name}"? Riwayat pesanan tetap tersimpan.
            </p>
            {deleteMenuItemMutation.error &&
                <div className="mt-3 p-3 bg-red-200 rounded-xl text-red-700 text-xs">
                    <p role="alert">{deleteMenuItemMutation.error.message}</p>
                </div>
            }
            <div className="flex gap-2 mt-6">
                <button
                    type="button"
                    onClick={onClose}
                    className="p-2 rounded-xl border border-gray-300 w-full"
                    disabled={deleteMenuItemMutation.isPending}
                >
                    Batal
                </button>
                <button
                    type="button"
                    onClick={() => deleteMenuItemMutation.mutate()}
                    className="p-2 rounded-xl bg-red-500 hover:bg-red-400 text-white w-full disabled:opacity-50"
                    disabled={deleteMenuItemMutation.isPending}
                >
                    {deleteMenuItemMutation.isPending ? "Menghapus..." : "Ya, Hapus"}
                </button>
            </div>
        </div>
    )
}
