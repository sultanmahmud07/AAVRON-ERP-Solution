import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { LogOut, ArrowLeft, RotateCw } from "lucide-react";
import { toast } from "sonner";
import { authApi, useLogoutMutation } from "@/redux/features/auth/auth.api";
import { useAppDispatch } from "@/redux/hook";

export default function Unauthorized() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const [logout] = useLogoutMutation();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout(undefined).unwrap();
    } catch {
      // Proceed with local cleanup even if logout endpoint fails
    }
    dispatch(authApi.util.resetApiState());
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("nexora_active_tenant_v1");
    sessionStorage.clear();
    toast.success("Logged out successfully");
    setIsLoggingOut(false);
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-center px-4">
      <div className="bg-secondary p-8 rounded-md shadow-lg max-w-md w-full">
        <h1 className="text-4xl font-extrabold text-red-500 mb-4">
          🚫 Access Denied!
        </h1>
        <p className="text-lg mb-6">
          Sorry! You are not authorized to view this page. 🙅‍♂️
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-primary text-white px-5 py-2.5 rounded-lg font-medium shadow hover:bg-primary/90 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-rose-600 text-white px-5 py-2.5 rounded-lg font-medium shadow hover:bg-rose-700 transition disabled:opacity-60 cursor-pointer"
          >
            {isLoggingOut ? (
              <RotateCw className="w-4 h-4 animate-spin" />
            ) : (
              <LogOut className="w-4 h-4" />
            )}
            <span>{isLoggingOut ? "Logging out..." : "Log Out"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
