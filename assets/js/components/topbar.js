import { $, node, clear, toast } from "../utils/dom.js";
import { auth } from "../api/auth.js";

export function topbar(user) {
 const bar = $("#topbar");
 
 if (!bar) {
  throw new Error(
   "Dashboard topbar element is missing."
  );
 }
 
 clear(bar);
 
 // Mobile sidebar toggle.
 const menu = node(
  "button",
  "☰",
  "btn secondary"
 );
 
 menu.type = "button";
 
 menu.setAttribute(
  "aria-label",
  "Toggle sidebar"
 );
 
 menu.setAttribute(
  "aria-controls",
  "sidebar"
 );
 
 menu.setAttribute(
  "aria-expanded",
  "false"
 );
 
 menu.addEventListener("click", () => {
  
  const sidebarElement = $("#sidebar");
  
  if (!sidebarElement) {
   return;
  }
  
  const isOpen =
   sidebarElement.classList.toggle("open");
  
  menu.setAttribute(
   "aria-expanded",
   String(isOpen)
  );
 });
 
 // Dashboard username.
 const username =
  user?.username ||
  user?.user?.username ||
  user?.subject ||
  user?.id ||
  user?.name ||
  "Administrator";
 
 const who = node(
  "span",
  username,
  "topbar-user"
 );
 
 // Logout button.
 const logoutButton = node(
  "button",
  "Sign out",
  "btn secondary"
 );
 
 logoutButton.type = "button";
 
 logoutButton.addEventListener(
  "click",
  async () => {
   
   logoutButton.disabled = true;
   logoutButton.textContent = "Signing out…";
   
   try {
    
    await auth.logout();
    
    window.location.replace("login.html");
    
   } catch (error) {
    
    if (error.status === 401) {
     window.location.replace("login.html");
     return;
    }
    
    toast(
     error.message || "Unable to sign out.",
     "error"
    );
    
    logoutButton.disabled = false;
    logoutButton.textContent = "Sign out";
   }
  }
 );
 
 bar.append(
  menu,
  who,
  logoutButton
 );
}