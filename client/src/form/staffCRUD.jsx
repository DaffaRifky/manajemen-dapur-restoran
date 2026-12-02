import { InputField } from "../components/inputComponents"

export default function StaffCRUD(){
    return(
        <form>
            <InputField textColor="black" type="text" label="Name"  />
            <InputField textColor="black" type="email" label="Email"  />
            <InputField textColor="black" type="password" label="Password"  />

            <button className="p-2 rounded-xl mt-4 bg-blue-500 hover:bg-blue-400 cursor-pointer text-center text-white w-full">Simpan</button>
        </form>
    )
}