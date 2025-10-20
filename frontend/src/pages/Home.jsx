// pages/Home.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import logo from "../assets/logo.png";
import { fetchRandomUser } from "../api/user";

const Home = () => {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        // 强制重新获取用户信息，确保用户已登录
        const data = await fetchRandomUser();
        setUser(data);
        // 保存到localStorage，确保整个应用都能访问
        localStorage.setItem("user", JSON.stringify(data));
      } catch (e) {
        console.error("Login failed:", e);
        // 如果获取用户失败，尝试使用缓存
        const cached = localStorage.getItem("user");
        if (cached) {
          const cachedUser = JSON.parse(cached);
          setUser(cachedUser);
        }
      }
    })();
  }, []);

  return (
    <div className="relative h-screen w-full overflow-hidden font-sans bg-gray-700">
      {/* Hero Background */}
      <div
        className="absolute inset-0 bg-cover bg-center filter brightness-75"
        style={{
          backgroundImage: "url(/assets/hero-bg.jpg)",
        }}
      />

      {/* Top Nav */}
      <header className="relative z-10 flex items-center justify-between px-8 py-4">
        <div className="flex items-center">
          <img src={logo} alt="DairyJet" className="h-10 w-auto" />
          {user ? (
            <div className="ml-4 flex items-center space-x-2">
              <span className="text-white text-lg">
                Hello,{" "}
                <strong>
                  {user.title} {user.last_name}
                </strong>
              </span>
              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                ✓ Logged In
              </span>
            </div>
          ) : (
            <span className="ml-4 text-white text-lg">Loading...</span>
          )}
        </div>

        <nav className="flex items-center space-x-6 text-white">
          <button
            onClick={() => navigate("/search")}
            className="hover:underline"
          >
            Flights
          </button>
          <button
            onClick={() => navigate("/my-bookings")}
            className="hover:underline"
          >
            My Bookings
          </button>
          {user && (
            <button
              onClick={async () => {
                try {
                  const newUser = await fetchRandomUser();
                  setUser(newUser);
                  localStorage.setItem("user", JSON.stringify(newUser));
                } catch (e) {
                  console.error("Failed to switch user:", e);
                }
              }}
              className="px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded text-sm transition"
            >
              Switch User
            </button>
          )}
        </nav>
      </header>

      {/* Hero Content Card */}
      <div className="relative z-10 flex items-center justify-center h-full px-4">
        <div className="backdrop-blur-md bg-white/20 border border-white/30 rounded-3xl max-w-md p-8 text-center">
          <h1 className="text-5xl font-extrabold text-white mb-4 drop-shadow-lg">
            Fly Your Way
          </h1>
          <p className="text-lg text-white/90 mb-6">
            Discover fast, local air routes with DairyJet’s custom booking
            experience.
          </p>
          <div className="flex justify-center gap-4">
            <button
              onClick={() => navigate("/search")}
              className="px-6 py-3 bg-gradient-to-r from-teal-400 to-blue-500 text-white rounded-full font-medium transform hover:scale-105 transition"
            >
              Book Now
            </button>
            <button
              onClick={() => navigate("/my-bookings")}
              className="px-6 py-3 bg-blue-400 text-white rounded-full font-medium transform hover:scale-105 transition"
            >
              View Bookings
            </button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="absolute bottom-4 w-full text-center text-white/70 text-xs z-10">
        © {new Date().getFullYear()} DairyJet. All rights reserved.
      </footer>
    </div>
  );
};

export default Home;
