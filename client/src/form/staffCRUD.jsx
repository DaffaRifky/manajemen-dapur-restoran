import { InputField, SubmitFormButton } from "./FormField"

export default function StaffCRUD(){
    return(
        <form>
            <p className="text-2xl">Tambah Waiter</p>
            <InputField textColor="black" type="text" label="Name"  />
            <InputField textColor="black" type="email" label="Email"  />
            <InputField textColor="black" type="password" label="Password"  />

            <SubmitFormButton text="Simpan" />
        </form>
    )
}