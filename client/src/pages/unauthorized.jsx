import { useState } from "react";
import { useNavigate } from "react-router";
import { supabase } from "../lib/supabase";

export default function Unauthorized() {
    const navigate = useNavigate();
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState("");

    async function handleLogout() {
        setIsLoggingOut(true);
        setLogoutError("");

        try {
            const { error } = await supabase.auth.signOut();
            if (error) throw error;

            navigate("/login", { replace: true });
        } catch (error) {
            console.error("Logout failed:", error);
            setLogoutError("Could not log out. Please try again.");
            setIsLoggingOut(false);
        }
    }

    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
            <h1 className="text-3xl font-bold">Access denied</h1>
            <p>You do not have permission to view this page.</p>
            <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="rounded-lg bg-[#1f2232] px-4 py-2 text-white hover:bg-[#596475] disabled:cursor-not-allowed disabled:opacity-60"
            >
                {isLoggingOut ? "Logging out..." : "Log out"}
            </button>
            {logoutError && <p role="alert" className="text-red-700">{logoutError}</p>}
        </main>
    );
}
