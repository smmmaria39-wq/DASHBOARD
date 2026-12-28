import {api} from "./client.js";export const analytics=q=>api.get("/analytics"+(q||""));
