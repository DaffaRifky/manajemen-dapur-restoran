// import icons 
import {
  LayoutDashboard,
  BookOpen,
  HandPlatter,
  ChefHat,
  Coins,
  ShoppingBasket
} from "lucide-react"
import { MejaIcon } from "../components/svg";

// import pages
import Login from "../pages/login";
import Signup from "../pages/signup";
import Dashboard from "../pages/owner/dashboard";
import Menu from "../pages/owner/menu";
import Waiter from "../pages/owner/staff/waiter";
import Chef from "../pages/owner/staff/chef";
import Cashier from "../pages/owner/staff/cashier";
import Meja from "../pages/owner/meja";
import Ingredients from "../pages/owner/ingredients";

// rute yang bisa diakses semua orang
export const publicRoutes = [
  { path: "/login",  element: <Login /> },
  { path: "/signup", element: <Signup />},
];

// rute yang hanya bisa diakses oleh pengguna yg login
export const appRoutes = [
  { path: "/dashboard", element: <Dashboard />, label: "Dashboard", icon: <LayoutDashboard /> },
  { path: "/meja", element: <Meja />, label: "Meja", icon: <MejaIcon /> },
  { path: "/Bahan-Bahan", element: <Ingredients />, label: "Bahan-Bahan", icon: <ShoppingBasket /> },
  { path: "/menu", element: <Menu />, label: "Menu", icon: <BookOpen /> },
];

export const subAppRoutes = [
  { path: "/staff/waiter", element: <Waiter />, label: "Waiter", icon: <HandPlatter /> },
  { path: "/staff/chef", element: <Chef />, label: "Chef", icon: <ChefHat /> },
  { path: "/staff/cashier", element: <Cashier />, label: "Cashier", icon: <Coins /> },
]

