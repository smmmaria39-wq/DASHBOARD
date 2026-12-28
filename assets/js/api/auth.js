import { api } from "./client.js";

export const auth = Object.freeze({
 
 login(credentials) {
  return api.post("/auth/login", credentials);
 },
 
 logout() {
  return api.post("/auth/logout");
 },
 
 me() {
  return api.get("/auth/me");
 }
 
});