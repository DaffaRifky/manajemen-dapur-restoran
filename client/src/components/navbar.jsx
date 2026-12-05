import { Menu } from "lucide-react"

export default function Navbar(props) {

    return(
        <div className="lg:ml-64 duration-300 h-15 bg-white shadow border-b-2 border-gray-200 flex items-center px-8 gap-4">
            <button
                className="p-2 rounded-lg bg-[#1f2232] hover:bg-[#e6a23c] text-[#f4ebbe] hover:text-[#1f2232] lg:hidden transition-colors duration-200"
                onClick={props.handleToggleMenu}
            >
                <Menu />
            </button>
            {props.children}
        </div>
    )
}