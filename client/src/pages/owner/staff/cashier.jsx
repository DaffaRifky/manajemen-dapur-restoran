import { useState } from "react"
import { Modal } from "../../../components/cards"
import { StaffTable } from "../../../components/table"
import { AddStaffForm, DeleteStaffForm, EditStaffForm } from "../../../form/staffForm"
import { InputField } from "../../../components/inputComponents"

export default function Cashier(){
    const [selectedStaff, setSelectedStaff] = useState(null)
    const [staffToDelete, setStaffToDelete] = useState(null)

    function closeModal(id) {
        document.getElementById(id)?.close()
    }

    return(
        <>
            <div className="flex gap-2 items-center mb-4">
                <div className="w-full">
                    <InputField placeholder="Cari nama atau email"/>
                </div>
                <button
                    className="bg-blue-500 text-white text-sm mt-1 px-4 py-2 rounded-lg w-50" id="add-Staff"
                    command="show-modal"
                    commandfor="add-staff"
                    onClick={() => {

                    }}
                >
                    Tambah Staff
                </button>
            </div>

            <Modal modalFor="add-staff" title="Tambah Cashier baru">
                <AddStaffForm role="Cashier" />
            </Modal>

            <StaffTable
                role="Cashier"
                onEdit={(staff) => {
                    setSelectedStaff(staff)
                    document.getElementById("edit-staff")?.showModal()
                }}
                onDelete={(staff) => {
                    setStaffToDelete(staff)
                    document.getElementById("delete-staff")?.showModal()
                }}
            />

            <Modal modalFor="edit-staff" title="Edit Cashier">
                {selectedStaff && (
                    <EditStaffForm
                        staff={selectedStaff}
                        onSuccess={() => closeModal("edit-staff")}
                    />
                )}
            </Modal>

            <Modal modalFor="delete-staff" title="Hapus Cashier">
                {staffToDelete && (
                    <DeleteStaffForm
                        staff={staffToDelete}
                        onSuccess={() => closeModal("delete-staff")}
                    />
                )}
            </Modal>
        </>
    )
}