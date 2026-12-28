import { auth } from "../api/auth.js";

import { $ } from "../utils/dom.js";

export async function init() {
 
 const form = $("#login-form");
 const errorBox = $("#login-error");
 
 if (!form || !errorBox) {
  throw new Error(
   "Login form or login error element is missing."
  );
 }
 
 // Check whether the user already has a valid session.
 try {
  
  const session = await auth.me();
  
  if (
   session &&
   session.authenticated !== false &&
   session.user !== null
  ) {
   window.location.replace("index.html");
   return;
  }
  
 } catch (error) {
  
  // 401 means the user needs to sign in.
  if (error.status === 401) {
   // Continue to display the login form.
  } else {
   console.warn(
    "Existing session could not be checked:",
    error
   );
   
   errorBox.textContent =
    "The backend session could not be verified. You can try signing in, but the backend authentication endpoints must be available.";
  }
 }
 
 form.addEventListener("submit", async (event) => {
  
  event.preventDefault();
  
  const button = form.querySelector(
   'button[type="submit"]'
  );
  
  const username =
   form.elements.username.value.trim();
  
  const password =
   form.elements.password.value;
  
  errorBox.textContent = "";
  
  if (!username || !password) {
   errorBox.textContent =
    "Enter your username and password.";
   
   return;
  }
  
  button.disabled = true;
  button.textContent = "Signing in…";
  
  try {
   
   // Request backend authentication.
   await auth.login({
    username,
    password
   });
   
   // Confirm the backend has established a session.
   const session = await auth.me();
   
   if (
    !session ||
    session.authenticated === false ||
    session.user === null
   ) {
    throw new Error(
     "Login was not confirmed by the backend."
    );
   }
   
   window.location.replace("index.html");
   
  } catch (error) {
   
   console.error(
    "Dashboard login failed:",
    error
   );
   
   errorBox.textContent =
    error.message || "Unable to sign in.";
   
  } finally {
   
   button.disabled = false;
   button.textContent = "Sign in";
  }
 });
}