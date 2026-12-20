import { useState } from "react";
import {
    Utensils,
    Plus,
    X,
    Pencil,
    Trash
} from "lucide-react";
import { MejaIcon } from "./svg";

export function Card(props) {
    return (
    <div style={{height: props.height, width: props.width}} className={`w-full bg-white rounded-2xl shadow flex flex-col p-4`} >
        {props.children}
    </div>
    )
}

export function Section(props){
    return(
        <>
        {props.addSection ? (

            <button
            className="bg-white hover:bg-gray-300 w-full py-3 px-8 rounded-2xl shadow font-bold mb-6 flex flex-row"
            command="show-modal"
            commandfor={props.modalFor}
            >
                {props.text}
                <Plus className="ml-auto"/>
            </button>

        ) : props.isLoading ? (
            <div className="bg-white rounded-2xl p-6 shadow font-bold mb-6 w-full flex flex-row justify-center items-center animate-pulse"></div>
        ) : props.readOnly ? (
            <div className="bg-white rounded-2xl shadow mb-6 w-full">
                <p className="py-3 px-8 font-bold">{props.text}</p>
            </div>
        ) : (

            <div className="bg-white rounded-2xl shadow font-bold mb-6 w-full flex flex-row justify-center items-center">

                <p className="py-3 px-8 ">{props.text}</p>
                <div className="ml-auto flex flex-row">
                    <button
                        className=" text-green-500 hover:text-white hover:bg-green-500 p-2 rounded-xl"
                        command="show-modal"
                        commandfor={props.editModalFor ?? props.modalFor}
                    >
                        <Pencil size={24}/>
                    </button>

                    <button
                        className=" text-red-500 hover:text-white hover:bg-red-500 p-2 rounded-xl mx-1"
                        command="show-modal"
                        commandfor={props.deleteModalFor ?? props.modalFor}
                    >
                        <Trash size={24}/>
                    </button>
                </div>

            </div>
        )}
        </>
    )
}

export function ImageCard(props){
    const [imageFailed, setImageFailed] = useState(false)

    const EditHover = () => {
        return(
            <button
                className="absolute flex inset-0 bg-green-300/50 items-center transition-opacity justify-center text-white opacity-0 hover:opacity-100"
                command="show-modal"
                commandfor={props.modalFor}
            >
                <Pencil size={64}/>
            </button>
        )
    }

    const AddHover = () => {
        return(
            <button
                type="button"
                aria-label={`Tambah ${props.name}`}
                onClick={props.onClick}
                className="absolute flex inset-0 bg-green-300/50 items-center transition-opacity justify-center text-white opacity-0 hover:opacity-100"
            >
                <Plus size={64} />
            </button>
        )
    }

    return(
        <div className="bg-white rounded-2xl shadow w-full h-60">
            {props.addCard ? ( // jika kartu digunakan untuk membuka modal
                <button
                    className="bg-white hover:bg-gray-300 cursor-pointer rounded-2xl shadow w-full h-60 flex items-center justify-center opacity-50"
                    onClick={props.onClick}
                    command="show-modal"
                    commandfor={props.modalFor}
                >
                    <Plus size={120}/>
                </button>
            ) : props.table ? ( // kartu untuk meja
                <div className="relative w-full h-40 rounded-t-2xl overflow-hidden">
                    {EditHover()}
                    <div className="w-full h-40 rounded-t-2xl bg-gray-100 flex items-center justify-center text-gray-500">
                        <MejaIcon size={64}/>
                    </div>
                </div>
            ) : props.image && !imageFailed ? ( //jika gambar error atau tidak ada
                <div className="relative w-full h-40 rounded-t-2xl overflow-hidden">
                    {props.selectable ? AddHover() : EditHover()}
                    <img
                        src={props.image}
                        alt={props.name}
                        onError={() => setImageFailed(true)}
                        className="rounded-t-2xl w-full h-40 object-cover"
                    />
                </div>
            ) : ( // kondisi default
                <div className="relative w-full h-40 rounded-t-2xl overflow-hidden">
                    {props.selectable ? AddHover() : EditHover()}
                    <div className="w-full h-40 rounded-t-2xl bg-gray-100 flex items-center justify-center text-gray-500">
                        <Utensils size={48} />
                    </div>
                </div>
            )}
            <div className="w-full">
                <h1 className="text-2xl mx-2">{props.name}</h1>
                <p className="text-sm mx-2">{props.subname}</p>
            </div>
        </div>
    )
}

export function Modal(props){
    return(
        <>
            <dialog
            id={props.modalFor}
            className={props.className ?? "fixed left-1/2 top-1/2 m-0 w-[calc(100%-2rem)] max-w-sm lg:max-w-md -translate-x-1/2 -translate-y-1/2 bg-white p-8 shadow-lg rounded-2xl"}
            onClose={props.onClose}
            >
                <div id="header" className="flex flex-row">
                    <div>
                        <p className="text-2xl">{props.title}</p>
                        {props.headerContent}
                    </div>
                    <button
                    className="ml-auto cursor-pointer"
                    disabled={props.closeDisabled}
                    commandfor={props.modalFor}
                    command="close"
                    >
                        <X />
                    </button>
                </div>
                <hr className="my-4"/>

                {props.children}

            </dialog>
        </>
    )
}