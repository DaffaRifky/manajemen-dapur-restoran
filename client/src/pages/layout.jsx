import { Outlet, useNavigate, useLocation, useOutletContext } from "react-router";
import Sidebar from "../components/sidebar";
import Navbar from "../components/navbar";
import { supabase } from "../lib/supabase";
import { useState } from "react";

export default function Layout(){
    const role = useOutletContext();

    // logout logic
    const navigate = useNavigate()
    async function handleLogout() {
        const { error } = await supabase.auth.signOut();

        if (error) {
            console.error("Logout failed:", error.message);
        }

        // checking if the logout succes or not
        const { data } = await supabase.auth.getSession();

        if (data.session !== null) {
            console.error("Logout verification failed: a session still exists");
            return;
        }

        console.log("Logout successful");

        navigate("/login", { replace: true });
    }

    // sidebar toggle logic
    const [isOpen, setIsOpen] = useState(false)
    const handleToggleMenu = () => {
        setIsOpen((prev) => !prev);
    };

    const location = useLocation();

    return (
    <div>
        <Sidebar
            handleLogout={handleLogout}
            handleToggleMenu={handleToggleMenu}
            isOpen={isOpen}
            role={role}
        />
        <Navbar handleToggleMenu={handleToggleMenu}>
            <p className="text-3xl">
                {location.pathname.length > 14 ?
                location.pathname.slice(1).charAt(0).toUpperCase() + location.pathname.slice(2, 10)
                : location.pathname.length >= 10 ?
                location.pathname.slice(1).charAt(6).toUpperCase() + location.pathname.slice(8)
                :
                location.pathname.slice(1).charAt(0).toUpperCase() + location.pathname.slice(2)}
            </p>
        </Navbar>
        <main className="lg:ml-64 duration-300 py-8 px-4 md:px-8 pt-23.5">
            <Outlet context={role} />
        </main>
    </div>
    );
}
