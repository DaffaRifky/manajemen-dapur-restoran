import { useState, type ChangeEvent } from "react"
import { InputField, SelectField } from "../components/inputComponents"
import { units } from "../data/ingredient"

export default function AddIngredientForm(){
    const [ingVal, setIngVal] = useState({
        name: "",
        total: "",
        unit: ""
    })

    return(
        <form action="">
            <InputField
                type="text"
                label="Name"
                placeholder="Masukan nama bahan"
                value={ingVal.name}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setIngVal({...ingVal, name: e.target.value})}
            />

            <div className="grid grid-cols-5 gap-4 mt-2">

                <div className="col-span-3">
                    <InputField
                        type="number"
                        label="Total"
                        value={ingVal.total ?? 0}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => setIngVal({...ingVal, total: e.target.value})}
                    />
                </div>

                <div className="col-span-2">
                    <SelectField
                        textColor="black"
                        label="Unit"
                        optionValue={units}
                    />
                </div>

            </div>

            <button
                className="p-2 w-full rounded-xl mt-4 bg-blue-500 hover:bg-blue-400 cursor-pointer text-center text-white disabled:opacity-60"
            >
                Simpan
            </button>

        </form>
    )
}