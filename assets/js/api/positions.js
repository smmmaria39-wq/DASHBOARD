import {api} from "./client.js";export const positions=()=>api.get("/trades");
