// import icons
import {
  LayoutDashboard,
  BookOpen,
  HandPlatter,
  ChefHat,
  Coins,
  ShoppingBasket,
  NotebookText,
  History
} from "lucide-react"
import { MejaIcon } from "../components/svg";

// import pages
import Login from "../pages/login";
import Signup from "../pages/signup";
import Unauthorized from "../pages/unauthorized";
import Dashboard from "../pages/owner/dashboard";
import Menu from "../pages/owner/menu";
import Waiter from "../pages/owner/staff/waiter";
import Chef from "../pages/owner/staff/chef";
import Cashier from "../pages/owner/staff/cashier";
import Meja from "../pages/owner/meja";
import Ingredients from "../pages/owner/ingredients";
import RingkasanWaiter from "../pages/waiter/ringkasan";
import Pesanan from "../pages/waiter/pesanan";
import RingkasanChef from "../pages/chef/ringkasan";
import RingkasanCashier from "../pages/cashier/ringkasan";
import Riwayat from "../pages/cashier/riwayat";

// rute yang bisa diakses semua orang
export const publicRoutes = [
  { path: "/login",  element: <Login /> },
  { path: "/signup", element: <Signup />},
  { path: "/unauthorized", element: <Unauthorized /> },
];

// rute yang hanya bisa diakses oleh pengguna yg login
export const appRoutes = [
  { path: "/dashboard", element: <Dashboard />, label: "Dashboard", icon: <LayoutDashboard />, role: "Owner" },
  { path: "/meja", element: <Meja />, label: "Meja", icon: <MejaIcon />, role: "Owner" },
  { path: "/bahan-bahan", element: <Ingredients />, label: "Bahan-Bahan", icon: <ShoppingBasket />, role: "Owner" },
  { path: "/menu", element: <Menu />, label: "Menu", icon: <BookOpen />, role: "Owner" },
  { path: "/ringkasan-waiter", element: <RingkasanWaiter />, label: "Ringkasan", icon: <LayoutDashboard />, role: "Waiter" },
  { path: "/pesanan", element: <Pesanan />, label: "Pesanan", icon: <NotebookText />, role: "Waiter" },
  { path: "/ringkasan-chef", element: <RingkasanChef />, label: "Ringkasan", icon: <LayoutDashboard />, role: "Chef" },
  { path: "/ringkasan-cashier", element: <RingkasanCashier />, label: "Ringkasan", icon: <LayoutDashboard />, role: "Cashier" },
  { path: "/riwayat", element: <Riwayat />, label: "Riwayat", icon: <History />, role: "Cashier" },
];

export const subAppRoutes = [
  { path: "/staff/waiter", element: <Waiter />, label: "Waiter", icon: <HandPlatter />, role: "Owner" },
  { path: "/staff/chef", element: <Chef />, label: "Chef", icon: <ChefHat />, role: "Owner" },
  { path: "/staff/cashier", element: <Cashier />, label: "Cashier", icon: <Coins />, role: "Owner" },
]

