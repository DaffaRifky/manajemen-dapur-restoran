import { Fragment, useState } from "react";
import { ImageCard, Section, Modal } from "../../components/cards"
import { useQuery } from "@tanstack/react-query";
import supabase from "../../lib/supabase";
import { getMenuCategory, getMenuItem } from "../../data/menu";
import { formatCurrency } from "../../data/menu";
import {
    AddMenuCategory,
    AddMenuItem,
    DeleteMenuCategory,
    DeleteMenuItem,
    EditMenuCategory,
    EditMenuItem,
} from "../../form/menuForm";

export default function Menu(){

    // rendering menu category
    const { data: menuCategory = [], isLoading: menuCatLoading} = useQuery({
        queryKey: ["menu-category"],
        queryFn: getMenuCategory,
    })

    // set the menu category for the add menu item modal form
    const [selectedCategory, setSelectedCategory] = useState(null)

    // render menu item
    const { data: menuItem = [], isLoading: menuItemLoading } = useQuery({
        queryKey: ["menu-items"],
        queryFn: getMenuItem,
    });

    return(
        <>

            {/* loading animation */}
            {menuCatLoading || menuItemLoading ? (
                <div className="animate-pulse">
                    <Section isLoading/>
                    <div className="grid gap-6 grid-cols-2 xs:grid-cols-3 xl:grid-cols-5 mb-8">
                        <ImageCard />
                        <ImageCard />
                        <ImageCard />
                    </div>
                    <Section isLoading />
                    <div className="grid gap-6 grid-cols-3 xl:grid-cols-5 mb-8">
                        <ImageCard />
                        <ImageCard />
                    </div>
                </div>
            ) : null }

            {/* map menu Categories and the menu items with corresponding Category */}
            {[...menuCategory].sort((a, b) => a.name.localeCompare(b.name)).map((category) => (
                <Fragment key={category.id}>

                    <Section
                        text={category.name}
                        editModalFor={`edit-category-${category.id}`}
                        deleteModalFor={`delete-category-${category.id}`}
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

                    <Modal
                        modalFor={`delete-category-${category.id}`}
                        title="Hapus Kategori"
                    >
                        <DeleteMenuCategory
                            category={category}
                            itemCount={menuItem.filter((item) => item.categoryId === category.id).length}
                            onClose={() => {
                                const dialog = document.getElementById(`delete-category-${category.id}`)
                                if (dialog instanceof HTMLDialogElement) dialog.close()
                            }}
                        />
                    </Modal>

                    <div className="grid gap-6 grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 mb-8">
                        {menuItem.filter((item) => item.categoryId === category.id).map((item) => {
                            const editModalId = `edit-menu-item-${item.id}`
                            const deleteModalId = `delete-menu-item-${item.id}`
                            const imageUrl = item.imagePath
                                ? supabase.storage.from("menu item images").getPublicUrl(item.imagePath).data.publicUrl
                                : undefined

                            return(
                                <Fragment key={item.id}>
                                    <ImageCard
                                        name={item.name}
                                        subname={formatCurrency(item.price)}
                                        image={imageUrl}
                                        modalFor={editModalId}
                                    />

                                    <Modal modalFor={editModalId} title="Edit Menu">
                                        <EditMenuItem
                                            item={item}
                                            categories={menuCategory}
                                            deleteModalId={deleteModalId}
                                            onClose={() => {
                                                const dialog = document.getElementById(editModalId)
                                                if (dialog instanceof HTMLDialogElement) dialog.close()
                                            }}
                                        />
                                    </Modal>

                                    <Modal modalFor={deleteModalId} title="Hapus Menu">
                                        <DeleteMenuItem
                                            item={item}
                                            onClose={() => {
                                                const dialog = document.getElementById(deleteModalId)
                                                if (dialog instanceof HTMLDialogElement) dialog.close()
                                            }}
                                        />
                                    </Modal>
                                </Fragment>
                            )
                        })}

                        {/* add new menu item card */}
                        <ImageCard
                            addCard
                            modalFor="card"
                            onClick={() => {
                                setSelectedCategory(category)
                            }}
                        />
                    </div>
                </Fragment>
            ))}

            {/* add new menu Category section */}
            {!menuItemLoading &&
                <Section text="Tambah Kategori Baru" addSection modalFor="section"/>
            }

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
            title={`Tambah ${selectedCategory?.name ?? ""} Baru`}
            >
                {selectedCategory && (
                    <AddMenuItem
                        categoryId={selectedCategory.id}
                        categoryName={selectedCategory.name}
                    />
                )}
            </Modal>

        </>
    )
}



