import { Fragment, useState } from "react";
import { ImageCard, Section, Modal } from "../../components/cards"
import { useQuery } from "@tanstack/react-query";
import supabase from "../../lib/supabase";
import { getMenuCategory, getMenuItem } from "../../data/menu";
import { AddMenuCategory, AddMenuItem, EditMenuCategory } from "../../form/menuForm";

export default function Menu(){

    // rendering menu category
    const { data: menuCategory = []} = useQuery({
        queryKey: ["menu-category"],
        queryFn: getMenuCategory,
    })

    // set the menu category for the add menu item modal form
    const [menuCat, setMenuCat] = useState("")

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

                    <Section
                        text={category.name}
                        editModalFor={`edit-category-${category.id}`}
                    />

                    {/* edit menu category modal */}
                    <Modal
                        modalFor={`edit-category-${category.id}`}
                        title="Edit Kategori"
                    >
                        <EditMenuCategory
                            category={category}
                            onClose={() => {
                                const dialog = document.getElementById(`edit-category-${category.id}`)
                                if (dialog instanceof HTMLDialogElement) dialog.close()
                            }}
                        />
                    </Modal>

                    <div className="grid gap-6 grid-cols-3 xl:grid-cols-5 mb-8">
                        {menuItem.filter((item) => item.categoryId === category.id).map((item) => {
                            const { data } = supabase.storage
                            .from("menu item images")
                            .getPublicUrl(item.imagePath);

                            return(
                                <ImageCard
                                    key={item.name}
                                    name={item.name}
                                    subname={`Rp.${item.price}`}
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
                                setMenuCat(category.name)
                            }}
                        />
                    </div>
                </Fragment>
            ))}

            {/* add new menu Category section */}
            <Section text="Tambah Kategori Baru" addSection modalFor="section"/>

            {/* add menu Category modal */}
            <Modal
            modalFor="section"
            title="Tambah Kategori Baru"
            >
                <AddMenuCategory />
            </Modal>



            {/* add menu item modal */}
            <Modal
            modalFor="card"
            title={`Tambah ${menuCat} Baru`}
            >
                <AddMenuItem category={menuCat} />
            </Modal>

        </>
    )
}



