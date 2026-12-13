import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Login from "./pages/Login.jsx";
import Premium from "./pages/Premium.jsx";
import Contact from "./pages/Contact.jsx";
import Profile from "./pages/Profile.jsx";

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/premium" element={<Premium />} />
      <Route path="/contato" element={<Contact />} />
      <Route path="/perfil" element={<Profile />} />
    </Routes>
  </BrowserRouter>,
);
