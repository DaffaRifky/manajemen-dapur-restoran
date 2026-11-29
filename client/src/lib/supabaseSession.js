import { supabase } from "./supabase";

export async function getSupabaseSession() {
        const {data: { session }, error} = await supabase.auth.getSession()

        if (error) throw error

        return session

        /*
        how to use inside a component:
        const session = await getSupabaseSession()
        if (!session) throw new Error("error message")
        */
}