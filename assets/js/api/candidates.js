import {api} from "./client.js";export const candidates=q=>api.get("/decisions"+(q||""));
