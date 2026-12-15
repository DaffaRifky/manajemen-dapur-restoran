import { InputField } from "../../components/inputComponents"
import { Modal } from "../../components/cards"
import { IngredientTable } from "../../components/table"
import AddIngredientForm from "../../form/ingredientForm"

export default function ingredients(){
    return(
        <>
            <div className="flex gap-2 items-center mb-4">
                <div className="w-full">
                    <InputField placeholder="Cari nama bahan"/>
                </div>
                <button
                    className="bg-blue-500 text-white text-sm mt-1 px-4 py-2 rounded-lg w-50"
                    command="show-modal"
                    commandfor="add-ingredient"
                >
                    Tambah Bahan
                </button>
            </div>

            <IngredientTable />

            <Modal modalFor="add-ingredient" title="Tambah Bahan baru">
                <AddIngredientForm />
            </Modal>
        </>
    )
}