import { Fragment, useState, type SubmitEvent, type ChangeEvent } from "react";
import { ImageCard, Section, Modal } from "../../../components/cards"
import { InputField, SubmitFormButton, TextAreaField } from "../../../form/FormField";
import { useMutation, useQuery } from "@tanstack/react-query";
import { getSupabaseSession } from "../../../lib/supabaseSession";
import supabase from "../../../lib/supabase";
import { getMenuCategory, getMenuItem } from "../../../data/menu";

export default function Menu(){

    // ================================================================
    //                  adding and displaying menu category
    // ================================================================

    // add new menu Category
    const [menuCat, setMenuCat] = useState("")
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
        onSuccess: () => {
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

    // rendering menu category
    const { data: menuCategory = []} = useQuery({
        queryKey: ["menu-category"],
        queryFn: getMenuCategory,
    })

    const [catText, setCatText] = useState("")

    // ================================================================
    //                  adding and displaying menu item
    // ================================================================

    // add new menu Item
    const [newMenuItemVal, setNewMenuItemVal] = useState({
        name: "",
        description: "",
        price: null as number | null,
        imagePath: "",
        category: ""
    })
    type MenuItemData = typeof newMenuItemVal

    const [imageFile, setImageFile] = useState(null as File | null)

    const menuItemMutation = useMutation({
        mutationFn: async (item: MenuItemData) => {
            if (!imageFile) throw new Error("Please choose an image")
            if (item.price === null) throw new Error("Please enter a price")

            const session = await getSupabaseSession()
            if (!session) throw new Error("No active session")

            const {data, error} = await supabase.storage
            .from("menu item images")
            .upload(item.imagePath, imageFile)

            if (error) throw error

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
        },

        onSuccess: () => {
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
        if (menuItemMutation.error) return
        menuItemMutation.mutate(newMenuItemVal)
    }

    // render menu item
    const { data: menuItem = [] } = useQuery({
        queryKey: ["menu-Item"],
        queryFn: getMenuItem,
    });

    return(
        <>

            {/* map menu Categories and the menu items with corresponding Category */}
            {[...menuCategory].sort((a, b) => a.name.localeCompare(b.name)).map((category) => (
                <Fragment  key={category.name}>

                    <Section text={category.name} />

                    <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 xl:grid-cols-6 mb-8">
                        {menuItem.filter((item) => item.categoryId === category.id).map((item) => {
                            const { data } = supabase.storage
                            .from("menu item images")
                            .getPublicUrl(item.imagePath);

                            return(
                                <ImageCard
                                    key={item.name}
                                    name={item.name}
                                    image={data.publicUrl}
                                />
                            )
                        })}

                        {/* add new menu item card */}
                        <ImageCard
                            image="add"
                            name=""
                            modalFor="card"
                            onClick={() => {
                                setNewMenuItemVal({...newMenuItemVal, category: category.name, imagePath: ""})
                                setCatText(category.name)
                            }}
                        />
                    </div>
                </Fragment>
            ))}

            {/* add new menu Category section */}
            <Section text="Tambah Kategori Baru" isAddSection="true" modalFor="section"/>

            {/* add menu Category modal form */}
            <Modal
            modalFor="section"
            title="Tambah Kategori Baru"
            >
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

                    <SubmitFormButton text="Simpan" />
                </form>

            </Modal>

            {/* add menu item modal form */}
            <Modal
            modalFor="card"
            title={`Tambah ${catText} Baru`}
            >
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
                    onChange={(e: ChangeEvent<HTMLInputElement>) => {
                        const file = e.target.files?.[0] ?? null

                        setNewMenuItemVal({...newMenuItemVal, imagePath: file ? `${newMenuItemVal.category}/${file.name}` : ""})

                        setImageFile(file)
                    }}
                />

                <SubmitFormButton text="Simpan" />

                </form>
            </Modal>

        </>
    )
}



