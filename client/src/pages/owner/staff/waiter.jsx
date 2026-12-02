import { Modal } from "../../../components/cards"
import Table from "../../../components/table"
import StaffCRUD from "../../../form/staffCRUD"
import { InputField } from "../../../components/inputComponents"

export default function Waiter(){
    return(
        <>
            <div className="flex gap-2 items-center mb-4">
                <div className="w-full">
                    <InputField placeholder="Cari nama atau email"/>
                </div>
                <button
                    className="bg-blue-500 text-white text-sm mt-1 px-4 py-2 rounded-lg w-1/5" id="add-Staff"
                    command="show-modal"
                    commandfor="add-staff"
                    onClick={() => {

                    }}
                >
                    Tambah Staff
                </button>
            </div>

            <Modal modalFor="add-staff" title="Tambah staff waiter baru">
                <StaffCRUD />
            </Modal>

            <Table />
        </>
    )
}